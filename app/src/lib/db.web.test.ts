import { beforeEach, describe, expect, it } from 'vitest';
import { getDb } from './db.web';

describe('db.web outbox', () => {
  beforeEach(() => {
    const store = globalThis.localStorage;
    if (store?.clear) store.clear();
  });

  it('keeps idempotency key and pending flag on the syncRepo insert shape', async () => {
    const db = await getDb();
    const id = `obx_${Date.now()}`;
    await db.runAsync(
      `INSERT INTO outbox (id, op, payloadJson, createdAt, synced, idempotencyKey, attempts)
       VALUES (?, ?, ?, ?, 0, ?, 0)`,
      [id, 'set_status', '{"listingId":"l1","status":"open"}', 10, 'set_status:l1'],
    );

    const pending = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM outbox WHERE synced = 0 ORDER BY createdAt ASC`,
    );
    const row = pending.find((r) => r.id === id);
    expect(row).toBeTruthy();
    expect(row?.idempotencyKey).toBe('set_status:l1');
    expect(Number(row?.synced)).toBe(0);

    await db.runAsync(`UPDATE outbox SET payloadJson = ? WHERE id = ?`, [
      '{"listingId":"l1","status":"completed"}',
      id,
    ]);
    const again = await db.getAllAsync<Record<string, unknown>>(
      `SELECT * FROM outbox WHERE synced = 0 ORDER BY createdAt ASC`,
    );
    const updated = again.find((r) => r.id === id);
    expect(String(updated?.payloadJson)).toContain('completed');
  });
});
