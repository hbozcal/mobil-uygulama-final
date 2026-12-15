import { describe, expect, it } from 'vitest';
import { makeIdempotencyKey } from './outboxIdempotency';

describe('makeIdempotencyKey', () => {
  it('is stable for same listing upsert', () => {
    const a = makeIdempotencyKey('upsert_listing', { id: 'lst_1', title: 'x' });
    const b = makeIdempotencyKey('upsert_listing', { id: 'lst_1', title: 'y' });
    expect(a).toBe('upsert_listing:lst_1');
    expect(a).toBe(b);
  });

  it('differs by listing for delete', () => {
    expect(makeIdempotencyKey('delete_listing', { listingId: 'a' })).toBe(
      'delete_listing:a',
    );
    expect(makeIdempotencyKey('delete_listing', { listingId: 'b' })).toBe(
      'delete_listing:b',
    );
  });

  it('uses response id for accept', () => {
    expect(
      makeIdempotencyKey('accept_response', {
        response: { id: 'rsp_9' },
        listing: { id: 'lst' },
      }),
    ).toBe('accept_response:rsp_9');
  });
});
