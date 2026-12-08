import type { Draft, Listing, ListingResponse, ListingStatus, ListingType } from '../types';
import { getDb } from '../lib/db';
import { canTransition, mergeStatus, normalizeStatus } from '../lib/status';
import {
  createListing as apiCreateListing,
  createResponse as apiCreateResponse,
  patchListingStatus as apiPatchStatus,
} from '../services/mobileApi';
import {
  getListingRow,
  listByAuthor as storeListByAuthor,
  listListingsByMahalle,
  listResponsesByListing,
  updateListingStatusLocal,
  upsertListing,
  upsertResponse,
} from './listingsStore';
import { enqueueOutbox, isOnline, syncMahalle } from './syncRepo';

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function listOpenByMahalle(mahalleId: string): Promise<Listing[]> {
  const all = await listListingsByMahalle(mahalleId);
  return all.filter((l) => l.status !== 'completed');
}

export function filterListings(
  items: Listing[],
  opts: { type?: ListingType | 'all'; query?: string },
): Listing[] {
  const q = (opts.query || '').trim().toLocaleLowerCase('tr');
  return items.filter((item) => {
    if (opts.type && opts.type !== 'all' && item.type !== opts.type) return false;
    if (!q) return true;
    return (
      item.title.toLocaleLowerCase('tr').includes(q) ||
      item.description.toLocaleLowerCase('tr').includes(q) ||
      item.authorName.toLocaleLowerCase('tr').includes(q)
    );
  });
}

export async function listByAuthor(authorId: string) {
  return storeListByAuthor(authorId);
}

export async function getListingById(id: string) {
  return getListingRow(id);
}

export async function listResponses(listingId: string) {
  return listResponsesByListing(listingId);
}

export async function seedIfEmpty(mahalleId: string) {
  const existing = await listListingsByMahalle(mahalleId);
  if (existing.length > 0) return;
  const now = Date.now();
  const seeds: Listing[] = [
    {
      id: `seed_${mahalleId}_1`,
      type: 'need',
      title: 'Matkap lazım',
      description: 'Birkaç vida için yarım saatlik matkap.',
      status: 'open',
      authorId: 'seed_ayse',
      authorName: 'Ayşe',
      mahalleId,
      createdAt: now - 3600_000,
      updatedAt: now - 3600_000,
    },
    {
      id: `seed_${mahalleId}_2`,
      type: 'offer',
      title: 'Merdiven ödünç',
      description: 'Alüminyum merdiven, akşama kadar boş.',
      status: 'open',
      authorId: 'seed_mehmet',
      authorName: 'Mehmet',
      mahalleId,
      createdAt: now - 7200_000,
      updatedAt: now - 7200_000,
    },
  ];
  for (const s of seeds) await upsertListing(s);
}

export async function publishListing(input: {
  mahalleId: string;
  type: ListingType;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  imageUri?: string | null;
}): Promise<{ listing: Listing; queued: boolean }> {
  const now = Date.now();
  const local: Listing = {
    id: newId('lst'),
    type: input.type,
    title: input.title.trim(),
    description: input.description.trim(),
    status: 'open',
    authorId: input.authorId,
    authorName: input.authorName,
    mahalleId: input.mahalleId,
    imageUri: input.imageUri ?? null,
    createdAt: now,
    updatedAt: now,
  };
  await upsertListing(local);

  if (!(await isOnline())) {
    await enqueueOutbox('create_listing', local);
    return { listing: local, queued: true };
  }

  try {
    const remote = await apiCreateListing({
      mahalleId: local.mahalleId,
      type: local.type,
      title: local.title,
      description: local.description,
      authorId: local.authorId,
      authorName: local.authorName,
      id: local.id,
      imageUri: local.imageUri,
    });
    await upsertListing({ ...remote, status: normalizeStatus(remote.status) });
    await syncMahalle(input.mahalleId);
    return { listing: remote, queued: false };
  } catch {
    await enqueueOutbox('create_listing', local);
    return { listing: local, queued: true };
  }
}

/** Offline bekleyen taslakları online olduğunda yayınlar. */
export async function flushPendingDrafts(session: {
  uid: string;
  displayName: string;
  mahalleId: string;
}): Promise<number> {
  const pending = await listPendingDrafts();
  let flushed = 0;
  for (const d of pending) {
    if (!d.title.trim()) continue;
    await publishListing({
      mahalleId: session.mahalleId,
      type: d.type,
      title: d.title,
      description: d.description,
      authorId: session.uid,
      authorName: session.displayName,
      imageUri: d.photoLocalUri,
    });
    await clearDraft(d.localId);
    flushed += 1;
  }
  return flushed;
}

export async function saveDraft(
  draft: Omit<Draft, 'localId' | 'updatedAt'> & { localId?: string },
) {
  const database = await getDb();
  const localId = draft.localId ?? newId('drf');
  const updatedAt = Date.now();
  await database.runAsync(
    `INSERT OR REPLACE INTO drafts
      (localId, type, title, description, photoLocalUri, pendingPublish, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?)`,
    [
      localId,
      draft.type,
      draft.title,
      draft.description,
      draft.photoLocalUri ?? null,
      draft.pendingPublish,
      updatedAt,
    ],
  );
  return { ...draft, localId, updatedAt } as Draft;
}

export async function getLatestDraft(): Promise<Draft | null> {
  const database = await getDb();
  return (
    (await database.getFirstAsync<Draft>(
      `SELECT * FROM drafts ORDER BY updatedAt DESC LIMIT 1`,
    )) ?? null
  );
}

export async function clearDraft(localId: string) {
  const database = await getDb();
  await database.runAsync(`DELETE FROM drafts WHERE localId = ?`, [localId]);
}

export async function listPendingDrafts(): Promise<Draft[]> {
  const database = await getDb();
  return database.getAllAsync<Draft>(
    `SELECT * FROM drafts WHERE pendingPublish = 1 ORDER BY updatedAt ASC`,
  );
}

export async function respondToListing(input: {
  listingId: string;
  from: { id: string; displayName: string };
  message: string;
  kind?: ListingResponse['kind'];
}): Promise<{ queued: boolean }> {
  const listing = await getListingRow(input.listingId);
  if (!listing) throw new Error('İlan bulunamadı');
  if (listing.authorId === input.from.id) {
    throw new Error('Kendi ilanına yanıt veremezsin.');
  }
  if (normalizeStatus(listing.status) === 'completed') {
    throw new Error('Tamamlanmış ilana yanıt verilemez.');
  }

  const now = Date.now();
  const kind = input.kind ?? 'reply';
  const response: ListingResponse = {
    id: newId('rsp'),
    listingId: listing.id,
    fromUserId: input.from.id,
    fromUserName: input.from.displayName,
    message: input.message.trim() || 'Yanıtlandı',
    kind,
    createdAt: now,
    updatedAt: now,
  };

  let nextStatus: ListingStatus = listing.status;
  if (kind === 'complete') nextStatus = 'completed';
  else if (listing.status === 'open') nextStatus = 'responded';
  else nextStatus = mergeStatus(listing.status, 'responded');

  const patched: Listing = { ...listing, status: nextStatus, updatedAt: now };
  await upsertResponse(response);
  await upsertListing(patched);

  if (!(await isOnline())) {
    await enqueueOutbox('create_response', { response, listing: patched });
    return { queued: true };
  }

  try {
    await apiCreateResponse({
      listingId: listing.id,
      fromUserId: input.from.id,
      fromUserName: input.from.displayName,
      message: response.message,
      kind,
      id: response.id,
    });
    await syncMahalle(listing.mahalleId);
    return { queued: false };
  } catch {
    await enqueueOutbox('create_response', { response, listing: patched });
    return { queued: true };
  }
}

export async function completeListing(id: string, actorId: string) {
  const listing = await getListingRow(id);
  if (!listing) throw new Error('İlan bulunamadı');
  if (listing.authorId !== actorId) throw new Error('Yalnız ilan sahibi tamamlayabilir');

  const current = normalizeStatus(listing.status);
  const next = mergeStatus(current, 'completed');
  if (next === current && !canTransition(current, 'completed')) {
    return;
  }
  if (next === current) return;

  const now = Date.now();
  await updateListingStatusLocal(id, next, now);

  if (!(await isOnline())) {
    await enqueueOutbox('patch_status', { id, status: next, updatedAt: now, actorId });
    return;
  }

  try {
    await apiPatchStatus(id, next, actorId);
    await syncMahalle(listing.mahalleId);
  } catch {
    await enqueueOutbox('patch_status', { id, status: next, updatedAt: now, actorId });
  }
}

export async function closeListing(id: string, actorId: string) {
  return completeListing(id, actorId);
}
