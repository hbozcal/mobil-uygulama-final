import { Platform } from 'react-native';
import { runMigrations } from '../db/migrations';
import type { AnyDb } from './dbTypes';

export type { AnyDb } from './dbTypes';

let nativeDb: AnyDb | null = null;

async function openNativeDb(): Promise<AnyDb> {
  if (nativeDb) return nativeDb;
  const SQLite = await import('expo-sqlite');
  const db = await SQLite.openDatabaseAsync('komsukapisi.db');
  await db.execAsync(`
    PRAGMA journal_mode = WAL;
    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      status TEXT NOT NULL,
      authorId TEXT NOT NULL,
      authorName TEXT NOT NULL,
      mahalleId TEXT NOT NULL,
      imageUri TEXT,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS drafts (
      localId TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      photoLocalUri TEXT,
      pendingPublish INTEGER NOT NULL DEFAULT 0,
      updatedAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS responses (
      id TEXT PRIMARY KEY NOT NULL,
      listingId TEXT NOT NULL,
      fromUserId TEXT NOT NULL,
      fromUserName TEXT NOT NULL,
      message TEXT NOT NULL,
      kind TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      updatedAt INTEGER NOT NULL
    );
    CREATE TABLE IF NOT EXISTS outbox (
      id TEXT PRIMARY KEY NOT NULL,
      op TEXT NOT NULL,
      payloadJson TEXT NOT NULL,
      createdAt INTEGER NOT NULL,
      synced INTEGER NOT NULL DEFAULT 0,
      idempotencyKey TEXT,
      attempts INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
  const cols = await db.getAllAsync<{ name: string }>(`PRAGMA table_info(listings)`);
  const names = new Set(cols.map((c) => c.name));
  if (!names.has('updatedAt')) {
    await db.execAsync(
      `ALTER TABLE listings ADD COLUMN updatedAt INTEGER NOT NULL DEFAULT 0`,
    );
    await db.runAsync(
      `UPDATE listings SET updatedAt = createdAt WHERE updatedAt = 0 OR updatedAt IS NULL`,
    );
  }
  await db.runAsync(`UPDATE listings SET status = 'completed' WHERE status = 'closed'`);
  const anyDb = db as unknown as AnyDb;
  await runMigrations(anyDb);
  nativeDb = anyDb;
  return nativeDb;
}

export async function getDb(): Promise<AnyDb> {
  if (Platform.OS === 'web') {
    const web = await import('./db.web');
    return (await web.getDb()) as unknown as AnyDb;
  }
  return openNativeDb();
}

export async function metaGet(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    const web = await import('./db.web');
    return web.metaGet(key);
  }
  const database = await openNativeDb();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function metaSet(key: string, value: string) {
  if (Platform.OS === 'web') {
    const web = await import('./db.web');
    return web.metaSet(key, value);
  }
  const database = await openNativeDb();
  await database.runAsync('INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)', [
    key,
    value,
  ]);
}
