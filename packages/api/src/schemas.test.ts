import { describe, expect, it } from 'vitest';
import {
  emptyOkSchema,
  listingSchema,
  mahalleListingsResponseSchema,
  neighborhoodSchema,
  verifyNeighborhoodSchema,
} from './schemas';

describe('listingSchema', () => {
  it('normalizes legacy closed status', () => {
    const parsed = listingSchema.parse({
      id: '1',
      type: 'need',
      title: 't',
      description: '',
      status: 'closed',
      authorId: 'u',
      authorName: 'U',
      mahalleId: 'm',
      createdAt: 1,
      updatedAt: 1,
    });
    expect(parsed.status).toBe('completed');
  });

  it('rejects missing id', () => {
    expect(() =>
      listingSchema.parse({
        type: 'need',
        title: 't',
        description: '',
        status: 'open',
        authorId: 'u',
        authorName: 'U',
        mahalleId: 'm',
        createdAt: 1,
        updatedAt: 1,
      }),
    ).toThrow();
  });
});

describe('mahalleListingsResponseSchema', () => {
  it('accepts array or page object', () => {
    const row = {
      id: '1',
      type: 'offer' as const,
      title: 't',
      description: 'd',
      status: 'open',
      authorId: 'u',
      authorName: 'U',
      mahalleId: 'm',
      createdAt: 1,
      updatedAt: 1,
    };
    expect(mahalleListingsResponseSchema.parse([row])).toHaveLength(1);
    const page = mahalleListingsResponseSchema.parse({
      items: [row],
      total: 1,
      limit: 20,
      offset: 0,
    });
    expect(Array.isArray(page)).toBe(false);
    if (!Array.isArray(page)) expect(page.total).toBe(1);
  });
});

describe('neighborhoodSchema', () => {
  it('defaults district', () => {
    const n = neighborhoodSchema.parse({ id: 'x', name: 'Yeşiltepe', city: 'İstanbul' });
    expect(n.district).toBe('Merkez');
  });
});

describe('verifyNeighborhoodSchema', () => {
  it('parses ok payload', () => {
    const v = verifyNeighborhoodSchema.parse({ ok: true, mahalleId: 'yesiltepe' });
    expect(v.ok).toBe(true);
  });
});

describe('emptyOkSchema', () => {
  it('accepts null body', () => {
    expect(emptyOkSchema.parse(null)).toBeUndefined();
  });
});
