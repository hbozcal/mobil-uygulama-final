import { getDb } from '../lib/db';
import { reportSilent } from '../lib/reportError';
import { canTransition, mergeStatus, normalizeStatus } from '../lib/status';
import type {
  Draft,
  Listing,
  ListingResponse,
  ListingStatus,
  ListingType,
} from '../types';
import {
  deleteListingRow,
  getListingRow,
  listListingsByMahalle,
  mapListing,
  upsertListing,
  upsertResponse,
} from './listingsStore';
import * as listingsApi from '../services/listingsApi';
import type { MahalleListingsPage } from '../services/listingsApi';
import {
  isLocalMediaUri,
  resolveMediaUrl,
  uploadMedia,
} from '../services/mediaApi';
import * as responsesApi from '../services/responsesApi';
import { makeIdempotencyKey } from '../lib/outboxIdempotency';
import {
  enqueueOutbox,
  isOnline,
  markOutboxSyncedByKey,
  syncMahalle,
} from './syncRepo';

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export type AuthorProfile = {
  id: string;
  displayName: string;
  mahalleId: string;
};

export async function seedIfEmpty(mahalleId: string) {
  const rows = await listListingsByMahalle(mahalleId);
  if (rows.length > 0) return;

  const now = Date.now();
  const seed: Listing[] = [
    {
      id: newId('lst'),
      type: 'need',
      title: 'Matkap lazım (bugün)',
      description: '2 saatliğine vidalı matkap.',
      status: 'open',
      authorId: 'seed_ayse',
      authorName: 'Ayşe',
      mahalleId,
      createdAt: now - 12 * 60 * 1000,
      updatedAt: now - 12 * 60 * 1000,
    },
    {
      id: newId('lst'),
      type: 'offer',
      title: 'Merdiven ödünç',
      description: 'Site kapısında bırakılabilir.',
      status: 'open',
      authorId: 'seed_mehmet',
      authorName: 'Mehmet',
      mahalleId,
      createdAt: now - 60 * 60 * 1000,
      updatedAt: now - 60 * 60 * 1000,
    },
    {
      id: newId('lst'),
      type: 'need',
      title: 'Kargo paketi alınır mı?',
      description: 'Bugün 16:00 civarı.',
      status: 'open',
      authorId: 'seed_elif',
      authorName: 'Elif',
      mahalleId,
      createdAt: now - 24 * 60 * 60 * 1000,
      updatedAt: now - 24 * 60 * 60 * 1000,
    },
  ];
  for (const item of seed) {
    await upsertListing(item);
  }
}

export async function listOpenByMahalle(mahalleId: string): Promise<Listing[]> {
  const all = await listListingsByMahalle(mahalleId);
  return all.filter((l) => l.status === 'open' || l.status === 'responded');
}

const FEED_PAGE_SIZE = 20;

export type SearchMahalleListingsOpts = {
  q?: string;
  type?: ListingType | 'all';
  limit?: number;
  offset?: number;
  /** H3 hücre listesi (browse radius k-ring) */
  cells?: string[];
};

/** Sunucu araması; dönen sayfayı sqlite’a yazar (çevrimdışı önbellek). */
export async function searchMahalleListings(
  mahalleId: string,
  opts: SearchMahalleListingsOpts = {},
): Promise<MahalleListingsPage> {
  const cells =
    opts.cells && opts.cells.length > 0 ? opts.cells.slice(0, 120).join(',') : undefined;
  const page = await listingsApi.listByMahalle(mahalleId, {
    status: 'active',
    q: opts.q,
    type: opts.type === 'all' || !opts.type ? undefined : opts.type,
    limit: opts.limit ?? FEED_PAGE_SIZE,
    offset: opts.offset ?? 0,
    cells,
  });
  for (const item of page.items) {
    await upsertListing(item);
  }
  return page;
}

export { FEED_PAGE_SIZE };

export async function getListingById(id: string): Promise<Listing | null> {
  const row = await getListingRow(id);
  if (!row || String(row.status) === 'withdrawn') return null;
  return row;
}

export function filterListings(
  items: Listing[],
  opts: { type?: ListingType | 'all'; query?: string },
): Listing[] {
  const q = opts.query?.trim().toLocaleLowerCase('tr') ?? '';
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

export async function listByAuthor(authorId: string): Promise<Listing[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Listing>(
    `SELECT * FROM listings WHERE authorId = ? ORDER BY createdAt DESC`,
    [authorId],
  );
  return rows.map(mapListing).filter((l) => String(l.status) !== 'withdrawn');
}

export async function listResponses(listingId: string): Promise<ListingResponse[]> {
  const db = await getDb();
  return db.getAllAsync<ListingResponse>(
    `SELECT * FROM responses WHERE listingId = ? ORDER BY createdAt ASC`,
    [listingId],
  );
}

async function resolveImageUriForPublish(
  imageUri: string | null | undefined,
  online: boolean,
): Promise<string | null> {
  if (!imageUri) return null;
  if (!isLocalMediaUri(imageUri)) {
    return imageUri.startsWith('/') ? resolveMediaUrl(imageUri) : imageUri;
  }
  if (!online) return imageUri;
  const uploaded = await uploadMedia(imageUri);
  return resolveMediaUrl(uploaded.url);
}

export async function publishListing(input: {
  type: ListingType;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  mahalleId: string;
  imageUri?: string | null;
  h3Index?: string;
  visibilityRadiusMeters?: number;
}): Promise<Listing> {
  const online = await isOnline();
  const imageUri = await resolveImageUriForPublish(input.imageUri, online);
  const now = Date.now();
  const item: Listing = {
    id: newId('lst'),
    type: input.type,
    title: input.title.trim(),
    description: input.description.trim(),
    status: 'open',
    authorId: input.authorId,
    authorName: input.authorName,
    mahalleId: input.mahalleId,
    imageUri: imageUri ?? null,
    createdAt: now,
    updatedAt: now,
    ...(input.h3Index ? { h3Index: input.h3Index } : {}),
    ...(input.visibilityRadiusMeters
      ? { visibilityRadiusMeters: input.visibilityRadiusMeters }
      : {}),
  };
  // Tek doğruluk: yerel + outbox (idempotencyKey = listing id); remote flushOutbox/sync ile
  await upsertListing(item);
  await enqueueOutbox('upsert_listing', item);
  if (online) {
    try {
      await listingsApi.create(item.mahalleId, {
        id: item.id,
        type: item.type,
        title: item.title,
        description: item.description,
        authorId: item.authorId,
        authorName: item.authorName,
        imageUri: item.imageUri,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
        h3Index: item.h3Index,
        visibilityRadiusMeters: item.visibilityRadiusMeters,
      });
      // Uzak başarı → aynı anahtarlı outbox satırını işaretlemek için sync flush
    } catch (e) {
      reportSilent(e, { where: 'listingsRepo.publish.remote' });
    }
    await syncMahalle(item.mahalleId);
  }
  return item;
}

/** Offline bekleyen taslakları online olduğunda yayınlar. */
export async function flushPendingDrafts(session: {
  uid: string;
  displayName: string;
  mahalleId: string;
  h3Index?: string;
  browseRadiusMeters?: number;
}): Promise<number> {
  const pending = await listPendingDrafts();
  let flushed = 0;
  for (const d of pending) {
    if (!d.title.trim()) continue;
    await publishListing({
      type: d.type,
      title: d.title,
      description: d.description,
      authorId: session.uid,
      authorName: session.displayName,
      mahalleId: session.mahalleId,
      imageUri: d.photoLocalUri,
      h3Index: session.h3Index,
      visibilityRadiusMeters: session.browseRadiusMeters,
    });
    await clearDraft(d.localId);
    flushed += 1;
  }
  return flushed;
}

/**
 * Komşu yanıtı / kabul: durum açık → yanıtlandı (ileriye doğru).
 * Çevrimdışıyken outbox’a yazılır; online olunca birleşir.
 */
export async function respondToListing(input: {
  listingId: string;
  from: { id: string; displayName: string };
  message: string;
  kind?: ListingResponse['kind'];
}): Promise<{ listing: Listing; response: ListingResponse; queued: boolean }> {
  const listing = await getListingRow(input.listingId);
  if (!listing) throw new Error('İlan bulunamadı.');
  if (listing.authorId === input.from.id) {
    throw new Error('Kendi ilanına yanıt veremezsin.');
  }
  if (
    normalizeStatus(listing.status) === 'completed' ||
    String(listing.status) === 'withdrawn'
  ) {
    throw new Error(
      String(listing.status) === 'withdrawn'
        ? 'Geri çekilmiş ilana yanıt verilemez.'
        : 'Tamamlanmış ilana yanıt verilemez.',
    );
  }

  const now = Date.now();
  const response: ListingResponse = {
    id: newId('rsp'),
    listingId: listing.id,
    fromUserId: input.from.id,
    fromUserName: input.from.displayName,
    message: input.message.trim() || 'Yanıtlandı',
    kind: input.kind ?? 'reply',
    createdAt: now,
    updatedAt: now,
  };
  await upsertResponse(response);

  const nextStatus = mergeStatus(listing.status, 'responded');
  const bumped: Listing = {
    ...listing,
    status: nextStatus,
    updatedAt: now,
  };
  await upsertListing(bumped);

  await enqueueOutbox('upsert_response', response);
  await enqueueOutbox('set_status', { listingId: listing.id, status: nextStatus });

  const online = await isOnline();
  let remoteOk = false;
  if (online) {
    try {
      await responsesApi.create(listing.id, {
        id: response.id,
        fromUserId: response.fromUserId,
        fromUserName: response.fromUserName,
        message: response.message,
        kind: response.kind,
        createdAt: response.createdAt,
        updatedAt: response.updatedAt,
      });
      remoteOk = true;
      await markOutboxSyncedByKey(makeIdempotencyKey('upsert_response', response));
      await markOutboxSyncedByKey(
        makeIdempotencyKey('set_status', {
          listingId: listing.id,
          status: nextStatus,
        }),
      );
    } catch (e) {
      reportSilent(e, { where: 'listingsRepo.update.remote' });
    }
    try {
      await syncMahalle(listing.mahalleId);
    } catch (e) {
      reportSilent(e, { where: 'listingsRepo.respond.sync' });
    }
  }

  return { listing: bumped, response, queued: !online || !remoteOk };
}

export async function updateListingFields(input: {
  listingId: string;
  actorId: string;
  title?: string;
  description?: string;
  imageUri?: string | null;
}): Promise<{ listing: Listing; queued: boolean }> {
  const row = await getListingRow(input.listingId);
  if (!row) throw new Error('İlan bulunamadı.');
  if (row.authorId !== input.actorId) {
    throw new Error('Yalnızca ilan sahibi düzenleyebilir.');
  }
  if (normalizeStatus(row.status) === 'completed') {
    throw new Error('Tamamlanmış ilan düzenlenemez.');
  }

  const online = await isOnline();
  let imageUri = row.imageUri ?? null;
  if (input.imageUri !== undefined) {
    imageUri = await resolveImageUriForPublish(input.imageUri, online);
  }

  const updated: Listing = {
    ...row,
    title: input.title !== undefined ? input.title.trim() : row.title,
    description:
      input.description !== undefined ? input.description.trim() : row.description,
    imageUri,
    updatedAt: Date.now(),
  };
  if (!updated.title) throw new Error('Başlık zorunlu.');

  await upsertListing(updated);
  await enqueueOutbox('patch_listing', {
    listingId: updated.id,
    title: updated.title,
    description: updated.description,
    imageUri: updated.imageUri,
  });

  if (online) {
    try {
      await listingsApi.patchFields(updated.id, {
        title: updated.title,
        description: updated.description,
        imageUri: updated.imageUri,
      });
    } catch (e) {
      reportSilent(e, { where: 'listingsRepo.patch.remote' });
    }
    await syncMahalle(updated.mahalleId);
  }

  return { listing: updated, queued: !online };
}

export async function withdrawListing(
  listingId: string,
  actorId: string,
): Promise<{ queued: boolean }> {
  const row = await getListingRow(listingId);
  if (!row) throw new Error('İlan bulunamadı.');
  if (row.authorId !== actorId) {
    throw new Error('Yalnızca ilan sahibi geri çekebilir.');
  }

  const online = await isOnline();
  if (!online) {
    throw new Error('İlanı geri çekmek için internet bağlantısı gerekir.');
  }

  await deleteListingRow(listingId);
  await enqueueOutbox('delete_listing', { listingId });

  try {
    await listingsApi.remove(listingId);
  } catch (e) {
    reportSilent(e, { where: 'listingsRepo.remove.remote' });
  }
  await syncMahalle(row.mahalleId);
  return { queued: false };
}

/** İlan sahibi bir komşunun yanıtını kabul eder (yardımcı seçimi). */
export async function acceptResponseByOwner(input: {
  listingId: string;
  responseId: string;
  ownerId: string;
}): Promise<{ listing: Listing; response: ListingResponse; queued?: boolean }> {
  const listing = await getListingRow(input.listingId);
  if (!listing) throw new Error('İlan bulunamadı.');
  if (listing.authorId !== input.ownerId) {
    throw new Error('Yalnızca ilan sahibi yanıt kabul edebilir.');
  }
  if (normalizeStatus(listing.status) === 'completed') {
    throw new Error('Tamamlanmış ilana yanıt kabul edilemez.');
  }

  const responses = await listResponses(input.listingId);
  const existing = responses.find((r) => r.id === input.responseId);
  if (!existing) throw new Error('Yanıt bulunamadı.');

  const online = await isOnline();
  const now = Date.now();

  if (!online) {
    const updatedResponse: ListingResponse = {
      ...existing,
      kind: 'accept',
      updatedAt: now,
    };
    const nextStatus = mergeStatus(listing.status, 'responded');
    const updatedListing: Listing = {
      ...listing,
      status: nextStatus,
      updatedAt: now,
    };
    await upsertResponse(updatedResponse);
    await upsertListing(updatedListing);
    await enqueueOutbox('accept_response', {
      listingId: input.listingId,
      responseId: input.responseId,
      response: updatedResponse,
      listing: updatedListing,
    });
    return { listing: updatedListing, response: updatedResponse, queued: true };
  }

  try {
    const result = await responsesApi.accept(input.listingId, input.responseId);
    await upsertListing(result.listing);
    await upsertResponse(result.response);
    // Uzak başarı → outbox’a yazma (çift flush / gereksiz retry yok)
    try {
      await syncMahalle(listing.mahalleId);
    } catch (syncErr) {
      reportSilent(syncErr, { where: 'listingsRepo.accept.sync' });
    }
    return { ...result, queued: false };
  } catch (e) {
    reportSilent(e, { where: 'listingsRepo.accept.remote' });
    const updatedResponse: ListingResponse = {
      ...existing,
      kind: 'accept',
      updatedAt: now,
    };
    const nextStatus = mergeStatus(listing.status, 'responded');
    const updatedListing: Listing = {
      ...listing,
      status: nextStatus,
      updatedAt: now,
    };
    await upsertResponse(updatedResponse);
    await upsertListing(updatedListing);
    await enqueueOutbox('accept_response', {
      listingId: input.listingId,
      responseId: input.responseId,
      response: updatedResponse,
      listing: updatedListing,
    });
    return { listing: updatedListing, response: updatedResponse, queued: true };
  }
}

export async function completeListing(
  listingId: string,
  actorId: string,
): Promise<Listing | null> {
  const row = await getListingRow(listingId);
  if (!row) return null;
  if (row.authorId !== actorId) {
    throw new Error('Yalnızca ilan sahibi tamamlayabilir.');
  }
  return setStatus(listingId, 'completed', actorId);
}

async function setStatus(
  listingId: string,
  to: ListingStatus,
  actorId: string,
): Promise<Listing | null> {
  const row = await getListingRow(listingId);
  if (!row) return null;

  const current = normalizeStatus(row.status);
  const next = mergeStatus(current, to);
  if (next === current && !canTransition(current, to)) {
    return row;
  }
  if (to === 'completed' && row.authorId !== actorId) {
    throw new Error('Yalnızca ilan sahibi tamamlayabilir.');
  }
  if (next === current) return row;

  const updated: Listing = {
    ...row,
    status: next,
    updatedAt: Date.now(),
  };
  await upsertListing(updated);
  await enqueueOutbox('set_status', { listingId, status: next });
  if (await isOnline()) {
    try {
      await listingsApi.patchStatus(listingId, { status: next, actorId });
    } catch (e) {
      reportSilent(e, { where: 'listingsRepo.patch.remote' });
    }
    await syncMahalle(updated.mahalleId);
  }
  return updated;
}

/** UI uyumu: tamamlandı (eski closed). */
export async function closeListing(id: string, authorId: string) {
  await completeListing(id, authorId);
}

export async function saveDraft(
  draft: Omit<Draft, 'localId' | 'updatedAt'> & { localId?: string },
) {
  const db = await getDb();
  const localId = draft.localId ?? newId('drf');
  const updatedAt = Date.now();
  await db.runAsync(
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
  const db = await getDb();
  return (
    (await db.getFirstAsync<Draft>(
      `SELECT * FROM drafts ORDER BY updatedAt DESC LIMIT 1`,
    )) ?? null
  );
}

export async function clearDraft(localId: string) {
  const db = await getDb();
  await db.runAsync(`DELETE FROM drafts WHERE localId = ?`, [localId]);
}

export async function listPendingDrafts(): Promise<Draft[]> {
  const db = await getDb();
  return db.getAllAsync<Draft>(
    `SELECT * FROM drafts WHERE pendingPublish = 1 ORDER BY updatedAt ASC`,
  );
}
