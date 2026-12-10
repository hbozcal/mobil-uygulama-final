import * as Network from 'expo-network';
import { AppState, type AppStateStatus } from 'react-native';
import { getDb } from '../lib/db';
import { mergeSnapshots } from '../lib/merge';
import { makeIdempotencyKey } from '../lib/outboxIdempotency';
import {
  createPollBackoff,
  nextPollBackoff,
  resetPollBackoff,
} from '../lib/pollBackoff';
import { reportSilent } from '../lib/reportError';
import { canTransition, mergeStatus, normalizeStatus } from '../lib/status';
import { getSyncBackendKind } from '../lib/syncConfig';
import {
  getActiveSyncLabel,
  pullMahalleSnapshot,
  pushMahalleSnapshot,
  subscribeMahalleSnapshot,
} from '../lib/syncStore';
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

export async function isOnline(): Promise<boolean> {
  const net = await Network.getNetworkStateAsync();
  return !!net.isConnected && net.isInternetReachable !== false;
}

export async function enqueueOutbox(
  op: OutboxOp['op'],
  payload: unknown,
): Promise<OutboxOp> {
  const db = await getDb();
  const idempotencyKey = makeIdempotencyKey(op, payload);

  const existing = await db.getFirstAsync<{ id: string }>(
    `SELECT id FROM outbox WHERE idempotencyKey = ? AND synced = 0 LIMIT 1`,
    [idempotencyKey],
  );
  if (existing) {
    return {
      id: existing.id,
      op,
      payloadJson: JSON.stringify(payload),
      createdAt: Date.now(),
      synced: 0,
      idempotencyKey,
      attempts: 0,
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

async function bumpOutboxAttempts(id: string) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE outbox SET attempts = COALESCE(attempts, 0) + 1 WHERE id = ?`,
    [id],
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
  const online = await isOnline();
  let flushed = 0;
  if (online) {
    flushed = await flushOutbox();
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
  const pending = await listPendingOutbox();
  let n = 0;
  for (const row of pending) {
    try {
      const payload = JSON.parse(row.payloadJson);
      if (row.op === 'upsert_listing') {
        await upsertListing(payload as Listing);
      } else if (row.op === 'upsert_response') {
        const listing = payload as ListingResponse;
        await upsertResponse(listing);
        await applyStatusBump(listing.listingId, 'responded');
      } else if (row.op === 'set_status') {
        const { listingId, status } = payload as {
          listingId: string;
          status: ListingStatus;
        };
        await applyStatusBump(listingId, status);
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
      } else if (row.op === 'delete_listing') {
        const { listingId } = payload as { listingId: string };
        await deleteListingRow(listingId);
      } else if (row.op === 'accept_response') {
        const data = payload as {
          response: ListingResponse;
          listing: Listing;
        };
        await upsertListing(data.listing);
        await upsertResponse(data.response);
      }
      await markOutboxSynced(row.id);
      n += 1;
    } catch (e) {
      await bumpOutboxAttempts(row.id);
      reportSilent(e, { where: 'syncRepo.flushOutbox', extra: { op: row.op, id: row.id } });
    }
  }
  return n;
}

async function applyStatusBump(listingId: string, to: ListingStatus) {
  const row = await getListingRow(listingId);
  if (!row) return;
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
    const local = await buildLocalSnapshot(mahalleId);
    const merged = mergeSnapshots(local, snap);
    await applySnapshotToLocal(merged);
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

  const tick = async () => {
    if (stopped || !appActive) return;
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
