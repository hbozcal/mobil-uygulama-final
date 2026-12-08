import * as Network from 'expo-network';
import { AppState, type AppStateStatus } from 'react-native';
import { getDb } from '../lib/db';
import { mergeSnapshots } from '../lib/merge';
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
  for (const item of snap.listings) {
    await upsertListing(item);
  }
  for (const r of snap.responses) {
    await upsertResponse(r);
  }
}

/**
 * Yerel + uzak birleştir → sqlite → bulut.
 * HTTP hub sunucuda da merge eder; dönen kanonik sonuç yerel yazılır.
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
  let merged: MahalleSnapshot = { ...local, revisedAt: Date.now() };

  if (online) {
    try {
      const remote = await pullMahalleSnapshot(mahalleId);
      if (remote) {
        merged = mergeSnapshots(local, remote);
      }
      await applySnapshotToLocal(merged);
      const fresh = await buildLocalSnapshot(mahalleId);
      const canonical = await pushMahalleSnapshot({ ...fresh, revisedAt: Date.now() });
      await applySnapshotToLocal(canonical);
      merged = canonical;
    } catch {
      // çevrimdışı / hub yok — yerel devam
      await applySnapshotToLocal(merged);
    }
  } else {
    await applySnapshotToLocal(merged);
  }

  return {
    listings: merged.listings.length,
    responses: merged.responses.length,
    flushed,
    backend: getActiveSyncLabel(),
  };
}

export async function flushOutbox(): Promise<number> {
  const pending = await listPendingOutbox();
  let n = 0;
  for (const row of pending) {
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
 * Gerçek zamanlı: Firebase onSnapshot / HTTP poll + AppState online flush.
 * Yenilemeden komşu değişikliklerini yansıtır.
 */
export function startMahalleRealtime(
  mahalleId: string,
  onChange: () => void,
  intervalMs = 4000,
): () => void {
  let stopped = false;
  const kind = getSyncBackendKind();

  const applyRemote = async (snap: MahalleSnapshot) => {
    if (stopped) return;
    const local = await buildLocalSnapshot(mahalleId);
    const merged = mergeSnapshots(local, snap);
    await applySnapshotToLocal(merged);
    onChange();
  };

  let unsubRemote = () => {};
  if (kind === 'firebase' || kind === 'http') {
    unsubRemote = subscribeMahalleSnapshot(mahalleId, (snap) => {
      applyRemote(snap).catch(() => {});
    });
  }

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

  // Lokal demoda poll; firebase/http’te subscribe + seyrek full sync
  const pollMs = kind === 'local' ? intervalMs : Math.max(intervalMs, 12000);
  const id = setInterval(tick, pollMs);
  tick();

  const onAppState = (state: AppStateStatus) => {
    if (state === 'active') tick();
  };
  const sub = AppState.addEventListener('change', onAppState);

  return () => {
    stopped = true;
    clearInterval(id);
    unsubRemote();
    sub.remove();
  };
}

export { getActiveSyncLabel, getSyncBackendKind };
