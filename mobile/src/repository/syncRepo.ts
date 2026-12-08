import * as Network from 'expo-network';
import { AppState, type AppStateStatus } from 'react-native';
import { getApiBaseUrl } from '../services/api';
import {
  createListing as apiCreateListing,
  createResponse as apiCreateResponse,
  getSnapshot,
  patchListingStatus as apiPatchStatus,
} from '../services/mobileApi';
import { mergeSnapshots } from '../lib/merge';
import { getActiveSyncLabel, getSyncBackendKind } from '../lib/syncConfig';
import { canTransition, mergeStatus, normalizeStatus } from '../lib/status';
import { recordFlushed, recordSyncFail, recordSyncOk } from '../lib/syncStats';
import { getDb } from '../lib/db';
import type { Listing, ListingResponse, ListingStatus, MahalleSnapshot, OutboxOp } from '../types';
import {
  getListingRow,
  listListingsByMahalle,
  listResponsesByMahalle,
  updateListingStatusLocal,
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
  const row: OutboxOp = {
    id: newId('obx'),
    op,
    payloadJson: JSON.stringify(payload),
    createdAt: Date.now(),
    synced: 0,
  };
  await db.runAsync(
    `INSERT INTO outbox (id, op, payloadJson, createdAt, synced) VALUES (?, ?, ?, ?, 0)`,
    [row.id, row.op, row.payloadJson, row.createdAt],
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

export async function buildLocalSnapshot(mahalleId: string): Promise<MahalleSnapshot> {
  return {
    mahalleId,
    listings: await listListingsByMahalle(mahalleId),
    responses: await listResponsesByMahalle(mahalleId),
    revisedAt: Date.now(),
  };
}

export async function applySnapshotToLocal(snap: MahalleSnapshot) {
  for (const item of snap.listings) await upsertListing(item);
  for (const r of snap.responses) await upsertResponse(r);
}

async function pushHttp(snap: MahalleSnapshot): Promise<MahalleSnapshot> {
  const res = await fetch(
    `${getApiBaseUrl()}/v1/mahalle/${encodeURIComponent(snap.mahalleId)}/snapshot`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify(snap),
    },
  );
  if (!res.ok) throw new Error(`push ${res.status}`);
  return (await res.json()) as MahalleSnapshot;
}

export async function flushOutbox(): Promise<number> {
  const pending = await listPendingOutbox();
  let flushed = 0;
  for (const row of pending) {
    try {
      const payload = JSON.parse(row.payloadJson) as Record<string, unknown>;
      if (row.op === 'create_listing') {
        const listing = payload as unknown as Listing;
        await apiCreateListing({
          mahalleId: listing.mahalleId,
          type: listing.type,
          title: listing.title,
          description: listing.description,
          authorId: listing.authorId,
          authorName: listing.authorName,
          id: listing.id,
          imageUri: listing.imageUri,
        });
      } else if (row.op === 'create_response') {
        const response = payload.response as ListingResponse;
        await apiCreateResponse({
          listingId: response.listingId,
          fromUserId: response.fromUserId,
          fromUserName: response.fromUserName,
          message: response.message,
          kind: response.kind,
          id: response.id,
        });
      } else if (row.op === 'patch_status') {
        const id = String(payload.id);
        const status = normalizeStatus(String(payload.status)) as ListingStatus;
        const actorId = String(payload.actorId || '');
        const existing = await getListingRow(id);
        if (existing) {
          const current = normalizeStatus(existing.status);
          const next = mergeStatus(current, status);
          if (next === current && !canTransition(current, status)) {
            await markOutboxSynced(row.id);
            flushed += 1;
            continue;
          }
          if (next === current) {
            await markOutboxSynced(row.id);
            flushed += 1;
            continue;
          }
          await updateListingStatusLocal(id, next, Number(payload.updatedAt) || Date.now());
          if (actorId) await apiPatchStatus(id, next, actorId);
        }
      }
      await markOutboxSynced(row.id);
      flushed += 1;
    } catch {
      break;
    }
  }
  return flushed;
}

export async function syncMahalle(mahalleId: string): Promise<{
  listings: number;
  responses: number;
  flushed: number;
}> {
  const online = await isOnline();
  let flushed = 0;
  if (online) flushed = await flushOutbox();

  const local = await buildLocalSnapshot(mahalleId);
  let merged: MahalleSnapshot = { ...local, revisedAt: Date.now() };

  if (online) {
    try {
      const remote = await getSnapshot(mahalleId);
      if (remote) merged = mergeSnapshots(local, remote);
      await applySnapshotToLocal(merged);
      const fresh = await buildLocalSnapshot(mahalleId);
      const canonical = await pushHttp({ ...fresh, revisedAt: Date.now() });
      await applySnapshotToLocal(canonical);
      merged = canonical;
      recordSyncOk();
    } catch {
      await applySnapshotToLocal(merged);
      recordSyncFail();
    }
  }

  recordFlushed(flushed);

  return {
    listings: merged.listings.length,
    responses: merged.responses.length,
    flushed,
  };
}

export { getActiveSyncLabel, getSyncBackendKind };

/** HTTP poll + full syncMahalle — cihazlar arası yenileme */
export function startMahalleRealtime(
  mahalleId: string,
  onChange: () => void,
  intervalMs = 10000,
): () => void {
  let stopped = false;
  const pollMs = Math.max(intervalMs, 10000);

  const tick = async () => {
    if (stopped) return;
    try {
      if (await isOnline()) {
        await syncMahalle(mahalleId);
        onChange();
      }
    } catch {
      // sonraki tur
    }
  };

  const poll = setInterval(tick, pollMs);
  void tick();

  const onApp = (state: AppStateStatus) => {
    if (state === 'active') void tick();
  };
  const sub = AppState.addEventListener('change', onApp);

  return () => {
    stopped = true;
    clearInterval(poll);
    sub.remove();
  };
}
