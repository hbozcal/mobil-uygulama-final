import type { Listing, ListingResponse, ListingStatus } from '../types';
import { getDb } from '../lib/db';
import { normalizeStatus } from '../lib/status';

export async function upsertListing(item: Listing) {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO listings
      (id, type, title, description, status, authorId, authorName, mahalleId, imageUri, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.type,
      item.title,
      item.description,
      normalizeStatus(item.status),
      item.authorId,
      item.authorName,
      item.mahalleId,
      item.imageUri ?? null,
      item.createdAt,
      item.updatedAt ?? item.createdAt,
    ],
  );
}

export async function upsertResponse(r: ListingResponse) {
  const db = await getDb();
  await db.runAsync(
    `INSERT OR REPLACE INTO responses
      (id, listingId, fromUserId, fromUserName, message, kind, createdAt, updatedAt)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      r.id,
      r.listingId,
      r.fromUserId,
      r.fromUserName,
      r.message,
      r.kind,
      r.createdAt,
      r.updatedAt ?? r.createdAt,
    ],
  );
}

export async function getListingRow(id: string): Promise<Listing | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Listing>('SELECT * FROM listings WHERE id = ?', [id]);
  if (!row) return null;
  return { ...row, status: normalizeStatus(row.status) };
}

export async function listListingsByMahalle(mahalleId: string): Promise<Listing[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Listing>(
    'SELECT * FROM listings WHERE mahalleId = ? ORDER BY createdAt DESC',
    [mahalleId],
  );
  return rows.map((r) => ({ ...r, status: normalizeStatus(r.status) }));
}

export async function listResponsesByListing(listingId: string): Promise<ListingResponse[]> {
  const db = await getDb();
  return db.getAllAsync<ListingResponse>(
    'SELECT * FROM responses WHERE listingId = ? ORDER BY createdAt ASC',
    [listingId],
  );
}

export async function listResponsesByMahalle(mahalleId: string): Promise<ListingResponse[]> {
  const db = await getDb();
  return db.getAllAsync<ListingResponse>(
    `SELECT r.* FROM responses r
     INNER JOIN listings l ON l.id = r.listingId
     WHERE l.mahalleId = ?
     ORDER BY r.createdAt ASC`,
    [mahalleId],
  );
}

export async function listByAuthor(authorId: string): Promise<Listing[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Listing>(
    'SELECT * FROM listings WHERE authorId = ? ORDER BY createdAt DESC',
    [authorId],
  );
  return rows.map((r) => ({ ...r, status: normalizeStatus(r.status) }));
}

export async function updateListingStatusLocal(
  id: string,
  status: ListingStatus,
  updatedAt = Date.now(),
) {
  const db = await getDb();
  await db.runAsync('UPDATE listings SET status = ?, updatedAt = ? WHERE id = ?', [
    status,
    updatedAt,
    id,
  ]);
}
