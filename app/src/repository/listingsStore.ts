import { getDb } from '../lib/db';
import { normalizeStatus } from '../lib/status';
import type { Listing, ListingResponse } from '../types';

/** Geri çekilmiş satır açık ilana dönüşmez (feed ayrıca süzer). */
function persistedStatus(raw: string | null | undefined): string {
  if (raw === 'withdrawn') return 'withdrawn';
  return normalizeStatus(raw);
}

export function mapListing(row: Listing): Listing {
  return {
    ...row,
    status: persistedStatus(row.status) as Listing['status'],
    updatedAt: row.updatedAt || row.createdAt,
    h3Index: row.h3Index ?? undefined,
    visibilityRadiusMeters: row.visibilityRadiusMeters ?? undefined,
  };
}

export async function upsertListing(item: Listing) {
  const db = await getDb();
  const status = persistedStatus(item.status);
  const updatedAt = item.updatedAt || item.createdAt || Date.now();
  await db.runAsync(
    `INSERT OR REPLACE INTO listings
      (id, type, title, description, status, authorId, authorName, mahalleId, imageUri, createdAt, updatedAt, h3Index, visibilityRadiusMeters)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      item.id,
      item.type,
      item.title,
      item.description,
      status,
      item.authorId,
      item.authorName,
      item.mahalleId,
      item.imageUri ?? null,
      item.createdAt,
      updatedAt,
      item.h3Index ?? null,
      item.visibilityRadiusMeters ?? null,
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
      r.updatedAt,
    ],
  );
}

export async function listListingsByMahalle(mahalleId: string): Promise<Listing[]> {
  const db = await getDb();
  const rows = await db.getAllAsync<Listing>(
    `SELECT * FROM listings WHERE mahalleId = ? ORDER BY createdAt DESC`,
    [mahalleId],
  );
  return rows.map(mapListing);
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

export async function getListingRow(id: string): Promise<Listing | null> {
  const db = await getDb();
  const row = await db.getFirstAsync<Listing>(`SELECT * FROM listings WHERE id = ?`, [id]);
  return row ? mapListing(row) : null;
}

export async function deleteListingRow(id: string) {
  const db = await getDb();
  const write = async () => {
    await db.runAsync(`DELETE FROM responses WHERE listingId = ?`, [id]);
    await db.runAsync(`DELETE FROM listings WHERE id = ?`, [id]);
  };
  if (db.withTransactionAsync) await db.withTransactionAsync(write);
  else await write();
}
