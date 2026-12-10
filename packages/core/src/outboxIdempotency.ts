import type { OutboxOp } from './types';

/** Aynı işlem iki kez kuyruğa yazılmasın diye deterministik anahtar */
export function makeIdempotencyKey(
  op: OutboxOp['op'],
  payload: unknown,
): string {
  if (op === 'upsert_listing') {
    const id = (payload as { id?: string }).id;
    return id ? `upsert_listing:${id}` : `upsert_listing:${stableJson(payload)}`;
  }
  if (op === 'upsert_response' || op === 'accept_response') {
    const id =
      op === 'accept_response'
        ? (payload as { response?: { id?: string } }).response?.id
        : (payload as { id?: string }).id;
    return id ? `${op}:${id}` : `${op}:${stableJson(payload)}`;
  }
  if (op === 'set_status' || op === 'patch_listing' || op === 'delete_listing') {
    const listingId = (payload as { listingId?: string }).listingId;
    return listingId ? `${op}:${listingId}` : `${op}:${stableJson(payload)}`;
  }
  return `${op}:${stableJson(payload)}`;
}

function stableJson(value: unknown): string {
  try {
    return JSON.stringify(value);
  } catch {
    return String(value);
  }
}
