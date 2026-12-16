import { createRequire } from 'module';
import { describe, expect, it } from 'vitest';

const require = createRequire(import.meta.url);
const { mergeListing, mergeSnapshots } = require('../src/merge.js');

function row(partial) {
  return {
    id: '1',
    type: 'need',
    title: 't',
    description: 'd',
    status: 'open',
    authorId: 'u',
    authorName: 'U',
    mahalleId: 'm',
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  };
}

describe('merge withdrawn', () => {
  it('does not resurrect a withdrawn listing from a newer open copy', () => {
    const merged = mergeListing(
      row({ status: 'withdrawn', updatedAt: 10, title: 'gone' }),
      row({ status: 'open', updatedAt: 99, title: 'back' }),
    );
    expect(merged.status).toBe('withdrawn');
  });

  it('snapshot merge keeps the withdrawn listing', () => {
    const snap = mergeSnapshots(
      {
        mahalleId: 'm',
        listings: [row({ status: 'withdrawn', updatedAt: 5 })],
        responses: [],
        revisedAt: 5,
      },
      {
        mahalleId: 'm',
        listings: [row({ status: 'open', updatedAt: 50, title: 'resurrected' })],
        responses: [],
        revisedAt: 50,
      },
    );
    expect(snap.listings).toHaveLength(1);
    expect(snap.listings[0].status).toBe('withdrawn');
  });
});
