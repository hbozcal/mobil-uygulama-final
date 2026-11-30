import { getDb } from '../lib/db';
import { isFirebaseConfigured } from '../lib/firebase';
import type { Draft, Listing, ListingType } from '../types';

function newId(prefix: string) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

export async function seedIfEmpty(mahalleId: string) {
  const db = await getDb();
  const row = await db.getFirstAsync<{ c: number }>(
    'SELECT COUNT(*) as c FROM listings WHERE mahalleId = ?',
    [mahalleId],
  );
  if ((row?.c ?? 0) > 0) return;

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
    },
  ];
  for (const item of seed) {
    await upsertListing(item);
  }
}

export async function upsertListing(item: Listing) {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO listings
      (id, type, title, description, status, authorId, authorName, mahalleId, imageUri, createdAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.type,
      item.title,
      item.description,
      item.status,
      item.authorId,
      item.authorName,
      item.mahalleId,
      item.imageUri ?? null,
      item.createdAt,
    ],
  );
}

export async function listOpenByMahalle(mahalleId: string): Promise<Listing[]> {
  const db = await getDb();
  return db.getAllAsync<Listing>(
    `SELECT * FROM listings
     WHERE mahalleId = ? AND status = 'open'
     ORDER BY createdAt DESC`,
    [mahalleId],
  );
}

export async function getListingById(id: string): Promise<Listing | null> {
  const db = await getDb();
  return (
    (await db.getFirstAsync<Listing>(`SELECT * FROM listings WHERE id = ?`, [id])) ?? null
  );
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
  return db.getAllAsync<Listing>(
    `SELECT * FROM listings WHERE authorId = ? ORDER BY createdAt DESC`,
    [authorId],
  );
}

export async function publishListing(input: {
  type: ListingType;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  mahalleId: string;
  imageUri?: string | null;
}): Promise<Listing> {
  const item: Listing = {
    id: newId('lst'),
    type: input.type,
    title: input.title.trim(),
    description: input.description.trim(),
    status: 'open',
    authorId: input.authorId,
    authorName: input.authorName,
    mahalleId: input.mahalleId,
    imageUri: input.imageUri ?? null,
    createdAt: Date.now(),
  };
  await upsertListing(item);
  // Firebase bağlıysa uzak yazım buraya eklenir; yoksa demo lokal yeterli.
  if (isFirebaseConfigured()) {
    // Yer tutucu: remote SDK kurulunca Firestore `listings` koleksiyonuna yaz.
  }
  return item;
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
      type: d.type,
      title: d.title,
      description: d.description,
      authorId: session.uid,
      authorName: session.displayName,
      mahalleId: session.mahalleId,
      imageUri: d.photoLocalUri,
    });
    await clearDraft(d.localId);
    flushed += 1;
  }
  return flushed;
}

export async function closeListing(id: string, authorId: string) {
  const db = await getDb();
  await db.runAsync(
    `UPDATE listings SET status = 'closed' WHERE id = ? AND authorId = ?`,
    [id, authorId],
  );
}

export async function saveDraft(draft: Omit<Draft, 'localId' | 'updatedAt'> & { localId?: string }) {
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
