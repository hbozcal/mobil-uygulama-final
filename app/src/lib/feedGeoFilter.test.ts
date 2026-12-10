import { describe, expect, it } from 'vitest';
import {
  browseCellsForSession,
  cellsQueryParam,
  filterListingsByCells,
  listingEffectiveH3,
} from './feedGeoFilter';
import { cellsInRadius } from './h3Grid';
import type { Listing } from '../types';

function listing(partial: Partial<Listing> & Pick<Listing, 'id'>): Listing {
  return {
    type: 'need',
    title: 't',
    description: 'd',
    status: 'open',
    authorId: 'u1',
    authorName: 'A',
    mahalleId: 'm1',
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  };
}

describe('browseCellsForSession', () => {
  it('returns null without h3Index', () => {
    expect(browseCellsForSession({})).toBeNull();
  });

  it('returns k-ring cells for radius', () => {
    const center = 'h8:0:0';
    const cells = browseCellsForSession({
      h3Index: center,
      browseRadiusMeters: 2500,
    });
    expect(cells).not.toBeNull();
    expect(cells!.length).toBeGreaterThan(1);
    expect(cells).toEqual(cellsInRadius(center, 2500));
  });
});

describe('filterListingsByCells', () => {
  it('passes through when cells empty', () => {
    const items = [listing({ id: 'a', h3Index: 'h8:1:1' })];
    expect(filterListingsByCells(items, null)).toEqual(items);
    expect(filterListingsByCells(items, [])).toEqual(items);
  });

  it('keeps listings without h3 when no mahalle fallback', () => {
    const items = [listing({ id: 'a' })];
    expect(filterListingsByCells(items, ['h8:0:0'])).toHaveLength(1);
  });

  it('filters by listing h3Index', () => {
    const items = [
      listing({ id: 'in', h3Index: 'h8:0:0' }),
      listing({ id: 'out', h3Index: 'h8:99:99' }),
    ];
    const filtered = filterListingsByCells(items, ['h8:0:0']);
    expect(filtered.map((x) => x.id)).toEqual(['in']);
  });

  it('uses mahalle H3 fallback', () => {
    const items = [listing({ id: 'a' })];
    expect(filterListingsByCells(items, ['h8:2:2'], 'h8:2:2')).toHaveLength(1);
    expect(filterListingsByCells(items, ['h8:0:0'], 'h8:2:2')).toHaveLength(0);
  });
});

describe('listingEffectiveH3 / cellsQueryParam', () => {
  it('prefers listing h3', () => {
    expect(listingEffectiveH3({ h3Index: 'a', mahalleId: 'm' }, 'b')).toBe('a');
  });

  it('joins cells for query', () => {
    expect(cellsQueryParam(['a', 'b'])).toBe('a,b');
    expect(cellsQueryParam(null)).toBeUndefined();
  });
});
