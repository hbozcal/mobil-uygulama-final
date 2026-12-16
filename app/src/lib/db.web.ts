/**
 * Web önizleme: expo-sqlite WASM SharedArrayBuffer/COOP olmadan açılmayabiliyor.
 * Bellek + localStorage yedekli hafif depo — yalnızca inceleme için.
 */

type Row = Record<string, unknown>;

const store: Record<string, Map<string, Row>> = {
  listings: new Map(),
  drafts: new Map(),
  responses: new Map(),
  outbox: new Map(),
  meta: new Map(),
};

/** localStorage anahtarı (gitleaks false-positive: generic-api-key değil). */
const WEB_DB_STORAGE_ID = 'komsukapisi.webdb.v1';

function persist() {
  try {
    const dump: Record<string, Row[]> = {};
    for (const [k, m] of Object.entries(store)) {
      dump[k] = [...m.values()];
    }
    localStorage.setItem(WEB_DB_STORAGE_ID, JSON.stringify(dump));
  } catch (e) {
    // Quota / private mode — sessiz log
    if (typeof console !== 'undefined') console.warn('[db.web.persist]', e);
  }
}

function restore() {
  try {
    const raw = localStorage.getItem(WEB_DB_STORAGE_ID);
    if (!raw) return;
    const dump = JSON.parse(raw) as Record<string, Row[]>;
    for (const [k, rows] of Object.entries(dump)) {
      if (!store[k]) store[k] = new Map();
      store[k].clear();
      for (const row of rows) {
        const id =
          (row.id as string) ||
          (row.localId as string) ||
          (row.key as string) ||
          JSON.stringify(row);
        store[k].set(id, row);
      }
    }
  } catch (e) {
    if (typeof console !== 'undefined') console.warn('[db.web.restore]', e);
  }
}

let ready = false;

/** Eski web satırları idempotency anahtarını `synced` alanına yazmıştı. */
function repairOutboxRow(row: Row): Row {
  const synced = row.synced;
  if (
    typeof synced === 'string' &&
    synced !== '0' &&
    synced !== '1' &&
    Number.isNaN(Number(synced))
  ) {
    if (row.idempotencyKey == null || row.idempotencyKey === '') {
      row.idempotencyKey = synced;
    }
    row.synced = 0;
  }
  if (row.attempts == null || Number.isNaN(Number(row.attempts))) row.attempts = 0;
  return row;
}

function repairStoredOutbox() {
  let changed = false;
  for (const [id, row] of store.outbox) {
    const beforeKey = row.idempotencyKey;
    const beforeSynced = row.synced;
    repairOutboxRow(row);
    if (row.idempotencyKey !== beforeKey || row.synced !== beforeSynced) {
      store.outbox.set(id, row);
      changed = true;
    }
  }
  if (changed) persist();
}

function outboxIsPending(synced: unknown): boolean {
  if (synced == null || synced === 0 || synced === '0') return true;
  if (typeof synced === 'string' && Number.isNaN(Number(synced))) return true;
  return Number(synced) === 0;
}

function pkFor(table: string, row: Row): string {
  if (table === 'drafts') return String(row.localId);
  if (table === 'meta') return String(row.key);
  return String(row.id);
}

class MemoryDb {
  async execAsync(_sql: string) {
    return;
  }

  async runAsync(sql: string, params: unknown[] = []) {
    const s = sql.replace(/\s+/g, ' ').trim();

    if (/^INSERT OR REPLACE INTO listings/i.test(s)) {
      const row = {
        id: params[0],
        type: params[1],
        title: params[2],
        description: params[3],
        status: params[4],
        authorId: params[5],
        authorName: params[6],
        mahalleId: params[7],
        imageUri: params[8],
        createdAt: params[9],
        updatedAt: params[10],
        h3Index: params[11] ?? null,
        visibilityRadiusMeters: params[12] ?? null,
      };
      store.listings.set(String(row.id), row);
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^INSERT OR REPLACE INTO responses/i.test(s)) {
      const row = {
        id: params[0],
        listingId: params[1],
        fromUserId: params[2],
        fromUserName: params[3],
        message: params[4],
        kind: params[5],
        createdAt: params[6],
        updatedAt: params[7],
      };
      store.responses.set(String(row.id), row);
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^INSERT OR REPLACE INTO drafts/i.test(s) || /^INSERT INTO drafts/i.test(s)) {
      const row: Row = {
        localId: params[0],
        type: params[1],
        title: params[2],
        description: params[3],
        photoLocalUri: params[4],
        pendingPublish: params[5],
        updatedAt: params[6],
      };
      store.drafts.set(String(row.localId), row);
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^INSERT OR REPLACE INTO outbox/i.test(s) || /^INSERT INTO outbox/i.test(s)) {
      // syncRepo: VALUES (?, ?, ?, ?, 0, ?, 0) — synced/attempts literal, 5. bağ idempotencyKey
      const literalSynced = /,\s*0\s*,\s*\?\s*,\s*0\s*\)/i.test(s);
      const row = literalSynced
        ? {
            id: params[0],
            op: params[1],
            payloadJson: params[2],
            createdAt: params[3],
            synced: 0,
            idempotencyKey: params[4] ?? null,
            attempts: 0,
          }
        : {
            id: params[0],
            op: params[1],
            payloadJson: params[2],
            createdAt: params[3],
            synced: params[4] ?? 0,
            idempotencyKey: params[5] ?? null,
            attempts: params[6] ?? 0,
          };
      store.outbox.set(String(row.id), repairOutboxRow(row));
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^INSERT OR REPLACE INTO meta/i.test(s)) {
      store.meta.set(String(params[0]), { key: params[0], value: params[1] });
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM responses WHERE listingId/i.test(s)) {
      for (const [id, r] of [...store.responses.entries()]) {
        if (r.listingId === params[0]) store.responses.delete(id);
      }
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM listings WHERE id/i.test(s)) {
      store.listings.delete(String(params[0]));
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM meta WHERE key/i.test(s)) {
      store.meta.delete(String(params[0]));
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM drafts$/i.test(s) || /^DELETE FROM drafts ;/i.test(s)) {
      store.drafts.clear();
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM outbox$/i.test(s) || /^DELETE FROM outbox ;/i.test(s)) {
      store.outbox.clear();
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM responses WHERE fromUserId/i.test(s)) {
      for (const [id, row] of [...store.responses.entries()]) {
        if (row.fromUserId === params[0]) store.responses.delete(id);
      }
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^DELETE FROM drafts WHERE localId/i.test(s)) {
      store.drafts.delete(String(params[0]));
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^UPDATE outbox SET synced = 1 WHERE id/i.test(s)) {
      const row = store.outbox.get(String(params[0]));
      if (row) {
        row.synced = 1;
        store.outbox.set(String(params[0]), row);
        persist();
      }
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^UPDATE outbox SET synced = 1 WHERE idempotencyKey/i.test(s)) {
      const key = String(params[0]);
      let changes = 0;
      for (const [id, row] of store.outbox) {
        if (row.idempotencyKey === key && Number(row.synced) === 0) {
          row.synced = 1;
          store.outbox.set(id, row);
          changes += 1;
        }
      }
      if (changes) persist();
      return { changes, lastInsertRowId: 0 };
    }

    if (/^UPDATE outbox SET payloadJson/i.test(s)) {
      const row = store.outbox.get(String(params[1]));
      if (row) {
        row.payloadJson = params[0];
        store.outbox.set(String(params[1]), row);
        persist();
      }
      return { changes: row ? 1 : 0, lastInsertRowId: 0 };
    }

    if (/^UPDATE outbox SET attempts/i.test(s)) {
      const row = store.outbox.get(String(params[0]));
      if (row) {
        row.attempts = Number(row.attempts ?? 0) + 1;
        store.outbox.set(String(params[0]), row);
        persist();
      }
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^UPDATE listings SET status = 'completed' WHERE status = 'closed'/i.test(s)) {
      for (const [id, row] of store.listings) {
        if (row.status === 'closed') {
          row.status = 'completed';
          store.listings.set(id, row);
        }
      }
      persist();
      return { changes: 1, lastInsertRowId: 0 };
    }

    if (/^UPDATE listings SET updatedAt/i.test(s)) {
      return { changes: 0, lastInsertRowId: 0 };
    }

    if (/^ALTER TABLE/i.test(s)) {
      return { changes: 0, lastInsertRowId: 0 };
    }

    console.warn('[webdb] unhandled runAsync', s.slice(0, 120));
    return { changes: 0, lastInsertRowId: 0 };
  }

  async getFirstAsync<T extends Row>(sql: string, params: unknown[] = []): Promise<T | null> {
    const rows = await this.getAllAsync<T>(sql, params);
    return rows[0] ?? null;
  }

  async getAllAsync<T extends Row>(sql: string, params: unknown[] = []): Promise<T[]> {
    const s = sql.replace(/\s+/g, ' ').trim();

    if (/PRAGMA user_version/i.test(s)) {
      return [{ user_version: 1 }] as unknown as T[];
    }

    if (/PRAGMA table_info\(listings\)/i.test(s)) {
      return [
        { name: 'id' },
        { name: 'type' },
        { name: 'title' },
        { name: 'description' },
        { name: 'status' },
        { name: 'authorId' },
        { name: 'authorName' },
        { name: 'mahalleId' },
        { name: 'imageUri' },
        { name: 'createdAt' },
        { name: 'updatedAt' },
        { name: 'h3Index' },
        { name: 'visibilityRadiusMeters' },
      ] as unknown as T[];
    }

    if (/PRAGMA table_info\(outbox\)/i.test(s)) {
      return [
        { name: 'id' },
        { name: 'op' },
        { name: 'payloadJson' },
        { name: 'createdAt' },
        { name: 'synced' },
        { name: 'idempotencyKey' },
        { name: 'attempts' },
      ] as unknown as T[];
    }

    if (/SELECT value FROM meta WHERE key/i.test(s)) {
      const row = store.meta.get(String(params[0]));
      return row ? ([row] as unknown as T[]) : [];
    }

    if (/SELECT \* FROM listings WHERE mahalleId/i.test(s)) {
      return [...store.listings.values()]
        .filter((r) => r.mahalleId === params[0])
        .sort((a, b) => Number(b.createdAt) - Number(a.createdAt)) as unknown as T[];
    }

    if (/SELECT \* FROM listings WHERE id/i.test(s)) {
      const row = store.listings.get(String(params[0]));
      return row ? ([row] as unknown as T[]) : [];
    }

    if (/SELECT id FROM listings WHERE authorId/i.test(s)) {
      return [...store.listings.values()]
        .filter((r) => r.authorId === params[0])
        .map((r) => ({ id: r.id })) as unknown as T[];
    }

    if (/SELECT \* FROM listings WHERE authorId/i.test(s)) {
      return [...store.listings.values()]
        .filter((r) => r.authorId === params[0])
        .sort((a, b) => Number(b.createdAt) - Number(a.createdAt)) as unknown as T[];
    }

    if (/FROM responses r INNER JOIN listings/i.test(s)) {
      const mahalleId = params[0];
      const listingIds = new Set(
        [...store.listings.values()]
          .filter((l) => l.mahalleId === mahalleId)
          .map((l) => l.id),
      );
      return [...store.responses.values()]
        .filter((r) => listingIds.has(r.listingId))
        .sort((a, b) => Number(a.createdAt) - Number(b.createdAt)) as unknown as T[];
    }

    if (/SELECT \* FROM responses WHERE listingId/i.test(s)) {
      return [...store.responses.values()]
        .filter((r) => r.listingId === params[0])
        .sort((a, b) => Number(a.createdAt) - Number(b.createdAt)) as unknown as T[];
    }

    if (/SELECT \* FROM drafts WHERE pendingPublish/i.test(s)) {
      return [...store.drafts.values()].filter(
        (d) => Number(d.pendingPublish) === 1,
      ) as unknown as T[];
    }

    if (/SELECT \* FROM drafts WHERE localId/i.test(s)) {
      const row = store.drafts.get(String(params[0]));
      return row ? ([row] as unknown as T[]) : [];
    }

    if (/SELECT \* FROM drafts/i.test(s)) {
      return [...store.drafts.values()] as unknown as T[];
    }

    if (/SELECT .+ FROM outbox WHERE idempotencyKey/i.test(s)) {
      const key = String(params[0]);
      const hit = [...store.outbox.values()].find(
        (o) => o.idempotencyKey === key && outboxIsPending(o.synced),
      );
      return hit
        ? ([
            {
              id: hit.id,
              payloadJson: hit.payloadJson,
              createdAt: hit.createdAt,
              attempts: hit.attempts ?? 0,
            },
          ] as unknown as T[])
        : [];
    }

    if (/SELECT \* FROM outbox WHERE synced = 0/i.test(s)) {
      return [...store.outbox.values()]
        .filter((o) => outboxIsPending(o.synced))
        .sort((a, b) => Number(a.createdAt) - Number(b.createdAt)) as unknown as T[];
    }

    if (/SELECT COUNT\(\*\) as c FROM outbox WHERE synced = 0/i.test(s)) {
      const c = [...store.outbox.values()].filter((o) => outboxIsPending(o.synced)).length;
      return [{ c }] as unknown as T[];
    }

    console.warn('[webdb] unhandled getAllAsync', s.slice(0, 120));
    return [];
  }
}

const memoryDb = new MemoryDb();

export async function getDb() {
  if (!ready) {
    restore();
    repairStoredOutbox();
    ready = true;
  }
  return memoryDb as unknown as import('expo-sqlite').SQLiteDatabase;
}

export async function metaGet(key: string): Promise<string | null> {
  await getDb();
  const row = store.meta.get(key);
  return row ? String(row.value) : null;
}

export async function metaSet(key: string, value: string) {
  await getDb();
  store.meta.set(key, { key, value });
  persist();
}

// silence unused in typecheck for helper
void pkFor;
