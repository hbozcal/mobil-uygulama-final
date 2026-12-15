/**
 * Basit migration koşucu — PRAGMA user_version.
 * v1: outbox.idempotencyKey + attempts + indeksler
 * v2: responses(listingId), listings(authorId)
 * v3: listings.h3Index + visibilityRadiusMeters
 */
import type { AnyDb } from './dbTypes';

export const SCHEMA_VERSION = 3;

export async function runMigrations(db: AnyDb): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  let version = row?.user_version ?? 0;

  if (version < 1) {
    await migrateTo1(db);
    await db.execAsync('PRAGMA user_version = 1');
    version = 1;
  }
  if (version < 2) {
    await migrateTo2(db);
    await db.execAsync('PRAGMA user_version = 2');
    version = 2;
  }
  if (version < 3) {
    await migrateTo3(db);
    await db.execAsync('PRAGMA user_version = 3');
  }
}

async function migrateTo1(db: AnyDb): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(outbox)`);
  const names = new Set(cols.map((c) => c.name));
  if (!names.has('idempotencyKey')) {
    await db.execAsync(`ALTER TABLE outbox ADD COLUMN idempotencyKey TEXT`);
  }
  if (!names.has('attempts')) {
    await db.execAsync(`ALTER TABLE outbox ADD COLUMN attempts INTEGER NOT NULL DEFAULT 0`);
  }
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_outbox_pending ON outbox (synced, createdAt)`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_listings_mahalle ON listings (mahalleId, status, updatedAt)`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_outbox_idempotency_key ON outbox (idempotencyKey)`,
  );
}

async function migrateTo2(db: AnyDb): Promise<void> {
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_responses_listing ON responses (listingId, createdAt)`,
  );
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_listings_author ON listings (authorId, updatedAt)`,
  );
}

async function migrateTo3(db: AnyDb): Promise<void> {
  const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(listings)`);
  const names = new Set(cols.map((c) => c.name));
  if (!names.has('h3Index')) {
    await db.execAsync(`ALTER TABLE listings ADD COLUMN h3Index TEXT`);
  }
  if (!names.has('visibilityRadiusMeters')) {
    await db.execAsync(`ALTER TABLE listings ADD COLUMN visibilityRadiusMeters INTEGER`);
  }
  await db.execAsync(
    `CREATE INDEX IF NOT EXISTS idx_listings_h3 ON listings (h3Index)`,
  );
}
