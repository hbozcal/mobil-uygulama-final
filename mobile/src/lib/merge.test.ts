import { describe, expect, it } from 'vitest';
import type { Listing, ListingResponse, MahalleSnapshot } from '../types';
import { mergeListing, mergeListings, mergeResponses, mergeSnapshots } from './merge';

function listing(partial: Partial<Listing> & Pick<Listing, 'id'>): Listing {
  return {
    type: 'need',
    title: 't',
    description: 'd',
    status: 'open',
    authorId: 'u1',
    authorName: 'U',
    mahalleId: 'm1',
    createdAt: 1000,
    updatedAt: 1000,
    ...partial,
  };
}

describe('mergeListing', () => {
  it('picks newer fields and merges status forward', () => {
    const a = listing({ id: '1', status: 'open', title: 'old', updatedAt: 1000 });
    const b = listing({ id: '1', status: 'responded', title: 'new', updatedAt: 2000 });
    const m = mergeListing(a, b);
    expect(m.title).toBe('new');
    expect(m.status).toBe('responded');
    expect(m.createdAt).toBe(1000);
    expect(m.updatedAt).toBe(2000);
  });
});

describe('mergeListings', () => {
  it('unions by id and sorts by createdAt desc', () => {
    const local = [listing({ id: 'a', createdAt: 3000 })];
    const remote = [
      listing({ id: 'b', createdAt: 2000 }),
      listing({ id: 'a', status: 'completed', createdAt: 3000, updatedAt: 4000 }),
    ];
    const merged = mergeListings(local, remote);
    expect(merged.map((x) => x.id)).toEqual(['a', 'b']);
    expect(merged[0].status).toBe('completed');
  });
});

describe('mergeResponses', () => {
  it('keeps newest version per id', () => {
    const local: ListingResponse[] = [
      { id: 'r1', listingId: 'l1', fromUserId: 'u', fromUserName: 'U', message: 'a', kind: 'reply', createdAt: 1, updatedAt: 1 },
    ];
    const remote: ListingResponse[] = [
      { id: 'r1', listingId: 'l1', fromUserId: 'u', fromUserName: 'U', message: 'b', kind: 'reply', createdAt: 1, updatedAt: 2 },
    ];
    const merged = mergeResponses(local, remote);
    expect(merged).toHaveLength(1);
    expect(merged[0].message).toBe('b');
  });
});

describe('mergeSnapshots', () => {
  it('merges listings and responses for same mahalle', () => {
    const a: MahalleSnapshot = {
      mahalleId: 'm1',
      listings: [listing({ id: '1', status: 'open' })],
      responses: [],
      revisedAt: 10,
    };
    const b: MahalleSnapshot = {
      mahalleId: 'm1',
      listings: [listing({ id: '1', status: 'responded', updatedAt: 20 })],
      responses: [],
      revisedAt: 20,
    };
    const m = mergeSnapshots(a, b);
    expect(m.mahalleId).toBe('m1');
    expect(m.listings[0].status).toBe('responded');
    expect(m.revisedAt).toBeGreaterThanOrEqual(20);
  });

  it('rejects mismatched mahalle', () => {
    const a: MahalleSnapshot = { mahalleId: 'm1', listings: [], responses: [], revisedAt: 0 };
    const b: MahalleSnapshot = { mahalleId: 'm2', listings: [], responses: [], revisedAt: 0 };
    expect(() => mergeSnapshots(a, b)).toThrow(/Mahalle/);
  });
});