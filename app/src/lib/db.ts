import * as SQLite from 'expo-sqlite';

let db: SQLite.SQLiteDatabase | null = null;

export async function getDb() {
  if (db) return db;
  db = await SQLite.openDatabaseAsync('komsukapisi.db');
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
      synced INTEGER NOT NULL DEFAULT 0
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
  await migrate(db);
  return db;
}

async function migrate(database: SQLite.SQLiteDatabase) {
  const cols = await database.getAllAsync<{ name: string }>(`PRAGMA table_info(listings)`);
  const names = new Set(cols.map((c) => c.name));
  if (!names.has('updatedAt')) {
    await database.execAsync(
      `ALTER TABLE listings ADD COLUMN updatedAt INTEGER NOT NULL DEFAULT 0`,
    );
    await database.runAsync(
      `UPDATE listings SET updatedAt = createdAt WHERE updatedAt = 0 OR updatedAt IS NULL`,
    );
  }
  // Eski closed → completed
  await database.runAsync(`UPDATE listings SET status = 'completed' WHERE status = 'closed'`);
}

export async function metaGet(key: string): Promise<string | null> {
  const database = await getDb();
  const row = await database.getFirstAsync<{ value: string }>(
    'SELECT value FROM meta WHERE key = ?',
    [key],
  );
  return row?.value ?? null;
}

export async function metaSet(key: string, value: string) {
  const database = await getDb();
  await database.runAsync(
    'INSERT OR REPLACE INTO meta (key, value) VALUES (?, ?)',
    [key, value],
  );
}
