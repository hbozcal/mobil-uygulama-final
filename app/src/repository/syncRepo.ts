import * as Network from 'expo-network';
import { AppState, type AppStateStatus } from 'react-native';
import { getDb } from '../lib/db';
import { ApiError } from '../lib/errors';
import { mergeSnapshots } from '../lib/merge';
import { makeIdempotencyKey } from '../lib/outboxIdempotency';
import {
  createPollBackoff,
  nextPollBackoff,
  resetPollBackoff,
} from '../lib/pollBackoff';
import { reportSilent } from '../lib/reportError';
import { withTimeout } from '../lib/withTimeout';
import { canTransition, mergeStatus, normalizeStatus } from '../lib/status';
import { getSyncBackendKind } from '../lib/syncConfig';
import {
  getActiveSyncLabel,
  pullMahalleSnapshot,
  pushMahalleSnapshot,
  subscribeMahalleSnapshot,
} from '../lib/syncStore';
import * as listingsApi from '../services/listingsApi';
import * as responsesApi from '../services/responsesApi';
import { getApiBaseUrl } from '../services/apiConfig';
import type { Listing, ListingResponse, ListingStatus, MahalleSnapshot, OutboxOp } from '../types';
import {
  deleteListingRow,
  getListingRow,
  listListingsByMahalle,
  listResponsesByMahalle,
  upsertListing,
  upsertResponse,
} from './listingsStore';

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

const ONLINE_PROBE_MS = 4_000;

/** Ağ yoklaması asılı kalırsa çevrimdışı say — feed ve yayın bekletilmesin. */
export async function isOnline(): Promise<boolean> {
  try {
    const net = await withTimeout(
      Network.getNetworkStateAsync(),
      ONLINE_PROBE_MS,
      'online-timeout',
    );
    // null reachable → bilinmiyor; bağlantı varsa online kabul (önceki davranış)
    return !!net.isConnected && net.isInternetReachable !== false;
  } catch (e) {
    reportSilent(e, { where: 'syncRepo.isOnline' });
    return false;
  }
}

/** sync / flush / realtime yazıları birbirinin üstüne yazmasın. */
let writeChain: Promise<void> = Promise.resolve();

function withWriteLock<T>(fn: () => Promise<T>): Promise<T> {
  const run = writeChain.then(fn, fn);
  writeChain = run.then(
    () => undefined,
    () => undefined,
  );
  return run;
}

export async function enqueueOutbox(
  op: OutboxOp['op'],
  payload: unknown,
): Promise<OutboxOp> {
  const db = await getDb();
  const idempotencyKey = makeIdempotencyKey(op, payload);

  const existing = await db.getFirstAsync<{
    id: string;
    payloadJson: string;
    createdAt: number;
    attempts: number;
  }>(
    `SELECT id, payloadJson, createdAt, attempts FROM outbox WHERE idempotencyKey = ? AND synced = 0 LIMIT 1`,
    [idempotencyKey],
  );
  if (existing) {
    // set_status: aynı listing için daha yüksek durumu koru (coalesce kaybı olmasın)
    if (op === 'set_status') {
      try {
        const prev = JSON.parse(existing.payloadJson) as {
          listingId: string;
          status: ListingStatus;
        };
        const next = payload as { listingId: string; status: ListingStatus };
        const merged = mergeStatus(
          normalizeStatus(prev.status),
          normalizeStatus(next.status),
        );
        if (merged !== normalizeStatus(prev.status)) {
          const upgraded = { listingId: next.listingId, status: merged };
          await db.runAsync(`UPDATE outbox SET payloadJson = ? WHERE id = ?`, [
            JSON.stringify(upgraded),
            existing.id,
          ]);
          return {
            id: existing.id,
            op,
            payloadJson: JSON.stringify(upgraded),
            createdAt: existing.createdAt,
            synced: 0,
            idempotencyKey,
            attempts: existing.attempts ?? 0,
          };
        }
      } catch (e) {
        reportSilent(e, { where: 'syncRepo.enqueueOutbox.set_status.upgrade' });
      }
    }
    return {
      id: existing.id,
      op,
      payloadJson: existing.payloadJson,
      createdAt: existing.createdAt,
      synced: 0,
      idempotencyKey,
      attempts: existing.attempts ?? 0,
    };
  }

  const row: OutboxOp = {
    id: newId('obx'),
    op,
    payloadJson: JSON.stringify(payload),
    createdAt: Date.now(),
    synced: 0,
    idempotencyKey,
    attempts: 0,
  };
  await db.runAsync(
    `INSERT INTO outbox (id, op, payloadJson, createdAt, synced, idempotencyKey, attempts)
     VALUES (?, ?, ?, ?, 0, ?, 0)`,
    [row.id, row.op, row.payloadJson, row.createdAt, row.idempotencyKey],
  );
  return row;
}

export async function listPendingOutbox(): Promise<OutboxOp[]> {
  const db = await getDb();
  return db.getAllAsync<OutboxOp>(
    `SELECT * FROM outbox WHERE synced = 0 ORDER BY createdAt ASC`,
  );
}

export async function countPendingOutbox(): Promise<number> {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    `SELECT COUNT(*) as c FROM outbox WHERE synced = 0`,
  );
  return row?.c ?? 0;
}

async function markOutboxSynced(id: string) {
  const db = await getDb();
  await db.runAsync(`UPDATE outbox SET synced = 1 WHERE id = ?`, [id]);
}

export async function markOutboxSyncedByKey(idempotencyKey: string) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE outbox SET synced = 1 WHERE idempotencyKey = ? AND synced = 0`,
    [idempotencyKey],
  );
}

async function bumpOutboxAttempts(id: string) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE outbox SET attempts = COALESCE(attempts, 0) + 1 WHERE id = ?`,
    [id],
  );
}

const OUTBOX_MAX_ATTEMPTS = 12;

function isPermanentOutboxError(e: unknown): boolean {
  const msg = e instanceof Error ? e.message : String(e);
  return (
    /\b(400|401|403|404)\b/.test(msg) ||
    /engellendi|bulunamad|geçersiz|NOT_FOUND|FORBIDDEN|UNAUTHORIZED/i.test(msg)
  );
}

export async function buildLocalSnapshot(mahalleId: string): Promise<MahalleSnapshot> {
  const listings = await listListingsByMahalle(mahalleId);
  const responses = await listResponsesByMahalle(mahalleId);
  return {
    mahalleId,
    listings,
    responses,
    revisedAt: Date.now(),
  };
}

export async function applySnapshotToLocal(snap: MahalleSnapshot) {
  const db = await getDb();
  const write = async () => {
    for (const item of snap.listings) {
      await upsertListing(item);
    }
    for (const r of snap.responses) {
      await upsertResponse(r);
    }
  };
  if (db.withTransactionAsync) {
    await db.withTransactionAsync(write);
  } else {
    await write();
  }
}

/**
 * Tek geçişli sync:
 * local → remote → merge → tek yazma → push → (gerekirse) tek yazma
 */
export async function syncMahalle(mahalleId: string): Promise<{
  listings: number;
  responses: number;
  flushed: number;
  backend: string;
}> {
  return withWriteLock(() => syncMahalleUnlocked(mahalleId));
}

async function syncMahalleUnlocked(mahalleId: string): Promise<{
  listings: number;
  responses: number;
  flushed: number;
  backend: string;
}> {
  const online = await isOnline();
  let flushed = 0;
  if (online) {
    flushed = await flushOutboxUnlocked();
  }

  const local = await buildLocalSnapshot(mahalleId);

  if (!online) {
    return {
      listings: local.listings.length,
      responses: local.responses.length,
      flushed,
      backend: getActiveSyncLabel(),
    };
  }

  let canonical = local;
  try {
    const remote = await pullMahalleSnapshot(mahalleId);
    canonical = remote ? mergeSnapshots(local, remote) : { ...local, revisedAt: Date.now() };
    await applySnapshotToLocal(canonical);

    const pushed = await pushMahalleSnapshot({
      ...canonical,
      revisedAt: Date.now(),
    });
    // Sunucu merge döndürdüyse tek ek yazma; aynıysa atla
    if (
      pushed.revisedAt !== canonical.revisedAt ||
      pushed.listings.length !== canonical.listings.length ||
      pushed.responses.length !== canonical.responses.length
    ) {
      await applySnapshotToLocal(pushed);
      canonical = pushed;
    }
  } catch (e) {
    reportSilent(e, { where: 'syncRepo.syncMahalle.remote' });
    await applySnapshotToLocal(canonical);
  }

  return {
    listings: canonical.listings.length,
    responses: canonical.responses.length,
    flushed,
    backend: getActiveSyncLabel(),
  };
}

export async function flushOutbox(): Promise<number> {
  return withWriteLock(() => flushOutboxUnlocked());
}

async function flushOutboxUnlocked(): Promise<number> {
  const pending = await listPendingOutbox();
  let n = 0;
  for (const row of pending) {
    try {
      const payload = JSON.parse(row.payloadJson);
      if (row.op === 'upsert_listing') {
        const listing = payload as Listing;
        await upsertListing(listing);
        if (getApiBaseUrl()) {
          try {
            let exists = false;
            try {
              await listingsApi.getById(listing.id);
              exists = true;
            } catch (lookupErr) {
              const missing =
                lookupErr instanceof ApiError &&
                (lookupErr.code === 'NOT_FOUND' || lookupErr.status === 404);
              if (!missing) throw lookupErr;
              exists = false;
            }
            if (!exists) {
              await listingsApi.create(listing.mahalleId, {
                id: listing.id,
                type: listing.type,
                title: listing.title,
                description: listing.description,
                authorId: listing.authorId,
                authorName: listing.authorName,
                imageUri: listing.imageUri,
                createdAt: listing.createdAt,
                updatedAt: listing.updatedAt,
                h3Index: listing.h3Index,
                visibilityRadiusMeters: listing.visibilityRadiusMeters,
              });
            }
          } catch (e) {
            reportSilent(e, { where: 'syncRepo.flushOutbox.upsert_listing.api' });
            throw e;
          }
        }
      } else if (row.op === 'upsert_response') {
        const response = payload as ListingResponse;
        await upsertResponse(response);
        await applyStatusBump(response.listingId, 'responded');
        if (getApiBaseUrl()) {
          try {
            await responsesApi.create(response.listingId, {
              id: response.id,
              fromUserId: response.fromUserId,
              fromUserName: response.fromUserName,
              message: response.message,
              kind: response.kind,
              createdAt: response.createdAt,
              updatedAt: response.updatedAt,
            });
          } catch (e) {
            reportSilent(e, { where: 'syncRepo.flushOutbox.upsert_response.api' });
            throw e;
          }
        }
      } else if (row.op === 'set_status') {
        const { listingId, status } = payload as {
          listingId: string;
          status: ListingStatus;
        };
        await applyStatusBump(listingId, status);
        if (getApiBaseUrl()) {
          try {
            const local = await getListingRow(listingId);
            await listingsApi.patchStatus(listingId, {
              status,
              actorId: local?.authorId || 'unknown',
            });
          } catch (e) {
            reportSilent(e, { where: 'syncRepo.flushOutbox.set_status.api' });
            throw e;
          }
        }
      } else if (row.op === 'patch_listing') {
        const patch = payload as {
          listingId: string;
          title: string;
          description: string;
          imageUri?: string | null;
        };
        const rowListing = await getListingRow(patch.listingId);
        if (rowListing) {
          await upsertListing({
            ...rowListing,
            title: patch.title,
            description: patch.description,
            imageUri: patch.imageUri ?? null,
            updatedAt: Date.now(),
          });
        }
        if (getApiBaseUrl()) {
          try {
            await listingsApi.patchFields(patch.listingId, {
              title: patch.title,
              description: patch.description,
              imageUri: patch.imageUri,
            });
          } catch (e) {
            reportSilent(e, { where: 'syncRepo.flushOutbox.patch_listing.api' });
            throw e;
          }
        }
      } else if (row.op === 'delete_listing') {
        const { listingId } = payload as { listingId: string };
        await deleteListingRow(listingId);
        if (getApiBaseUrl()) {
          try {
            await listingsApi.remove(listingId);
          } catch (e) {
            reportSilent(e, { where: 'syncRepo.flushOutbox.delete_listing.api' });
            throw e;
          }
        }
      } else if (row.op === 'accept_response') {
        const data = payload as {
          listingId: string;
          responseId: string;
          response: ListingResponse;
          listing: Listing;
        };
        await upsertListing(data.listing);
        await upsertResponse(data.response);
        if (getApiBaseUrl()) {
          try {
            await responsesApi.accept(data.listingId, data.responseId);
          } catch (acceptErr) {
            // Yanıt sunucuda yoksa önce oluştur, sonra kabulü dene
            try {
              await responsesApi.create(data.listingId, {
                id: data.response.id,
                fromUserId: data.response.fromUserId,
                fromUserName: data.response.fromUserName,
                message: data.response.message,
                kind: data.response.kind === 'accept' ? 'reply' : data.response.kind,
                createdAt: data.response.createdAt,
                updatedAt: data.response.updatedAt,
              });
              await responsesApi.accept(data.listingId, data.responseId);
            } catch (e) {
              reportSilent(e, {
                where: 'syncRepo.flushOutbox.accept_response.api',
                extra: { first: String(acceptErr) },
              });
              throw e;
            }
          }
        }
      }
      await markOutboxSynced(row.id);
      n += 1;
    } catch (e) {
      await bumpOutboxAttempts(row.id);
      const attempts = (row.attempts ?? 0) + 1;
      const permanent = isPermanentOutboxError(e);
      if (permanent || attempts >= OUTBOX_MAX_ATTEMPTS) {
        await markOutboxSynced(row.id);
        reportSilent(e, {
          where: 'syncRepo.flushOutbox.deadLetter',
          extra: { op: row.op, id: row.id, attempts, permanent },
        });
      } else {
        reportSilent(e, {
          where: 'syncRepo.flushOutbox',
          extra: { op: row.op, id: row.id, attempts },
        });
      }
    }
  }
  return n;
}

async function applyStatusBump(listingId: string, to: ListingStatus) {
  const row = await getListingRow(listingId);
  if (!row || String(row.status) === 'withdrawn') return;
  const current = normalizeStatus(row.status);
  const next = mergeStatus(current, normalizeStatus(to));
  if (next === current && !canTransition(current, to)) {
    return;
  }
  if (next === current) return;
  await upsertListing({ ...row, status: next, updatedAt: Date.now() });
}

/**
 * Gerçek zamanlı: AppState arka planda poll yok; boşta üstel backoff.
 */
export function startMahalleRealtime(
  mahalleId: string,
  onChange: () => void,
  intervalMs = 4000,
): () => void {
  let stopped = false;
  let timer: ReturnType<typeof setTimeout> | null = null;
  let appActive = AppState.currentState === 'active';
  let backoff = createPollBackoff(
    intervalMs,
    Math.max(intervalMs * 15, 60_000),
  );
  const kind = getSyncBackendKind();

  const applyRemote = async (snap: MahalleSnapshot) => {
    if (stopped) return;
    await withWriteLock(async () => {
      if (stopped) return;
      const local = await buildLocalSnapshot(mahalleId);
      const merged = mergeSnapshots(local, snap);
      await applySnapshotToLocal(merged);
    });
    if (stopped) return;
    backoff = resetPollBackoff(backoff);
    onChange();
  };

  let unsubRemote = () => {};

  const attachRemote = () => {
    unsubRemote();
    unsubRemote = () => {};
    if (kind !== 'firebase' && kind !== 'http') return;
    unsubRemote = subscribeMahalleSnapshot(mahalleId, (snap) => {
      applyRemote(snap).catch((e) =>
        reportSilent(e, { where: 'syncRepo.realtime.subscribe' }),
      );
    });
  };

  const detachRemote = () => {
    unsubRemote();
    unsubRemote = () => {};
  };

  const schedule = () => {
    if (stopped || !appActive) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => {
      void tick();
    }, backoff.intervalMs);
  };

  let ticking = false;
  const tick = async () => {
    if (stopped || !appActive || ticking) return;
    ticking = true;
    try {
      if (await isOnline()) {
        const before = await buildLocalSnapshot(mahalleId);
        await syncMahalle(mahalleId);
        const after = await buildLocalSnapshot(mahalleId);
        const changed =
          before.revisedAt !== after.revisedAt ||
          before.listings.length !== after.listings.length ||
          before.responses.length !== after.responses.length;
        if (changed) {
          backoff = resetPollBackoff(backoff);
          onChange();
        } else {
          backoff = nextPollBackoff(backoff);
        }
      } else {
        backoff = nextPollBackoff(backoff);
      }
    } catch (e) {
      reportSilent(e, { where: 'syncRepo.realtime.poll' });
      backoff = nextPollBackoff(backoff);
    } finally {
      ticking = false;
      schedule();
    }
  };

  // Lokal: sık; firebase/http: seyrek yedek poll
  if (kind !== 'local') {
    backoff = createPollBackoff(Math.max(intervalMs, 12_000), 60_000);
  }

  if (appActive) attachRemote();
  schedule();
  void tick();

  const onAppState = (state: AppStateStatus) => {
    appActive = state === 'active';
    if (state === 'active') {
      attachRemote();
      backoff = resetPollBackoff(backoff);
      void tick();
    } else {
      // Arka planda SSE / Firestore / http poll yok
      detachRemote();
      if (timer) {
        clearTimeout(timer);
        timer = null;
      }
    }
  };
  const sub = AppState.addEventListener('change', onAppState);

  return () => {
    stopped = true;
    if (timer) clearTimeout(timer);
    detachRemote();
    sub.remove();
  };
}

export { getActiveSyncLabel, getSyncBackendKind };
