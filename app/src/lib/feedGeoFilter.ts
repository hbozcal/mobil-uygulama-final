/**
 * Mahalle akışında H3 hücre / yarıçap filtresi.
 * İlanda h3Index yoksa (eski kayıt) mahalle hücresine düşülür; o da yoksa geçer.
 */
import { cellsInRadius } from './h3Grid';
import { GEO } from './geoPolicy';
import type { Listing } from '../types';

export function browseCellsForSession(opts: {
  h3Index?: string | null;
  browseRadiusMeters?: number | null;
}): string[] | null {
  const cell = opts.h3Index?.trim();
  if (!cell) return null;
  const radius = opts.browseRadiusMeters && opts.browseRadiusMeters > 0
    ? opts.browseRadiusMeters
    : GEO.BASE_RADIUS_M;
  return cellsInRadius(cell, radius);
}

export function listingEffectiveH3(
  listing: Pick<Listing, 'h3Index' | 'mahalleId'>,
  mahalleH3?: string | null,
): string | undefined {
  if (listing.h3Index?.trim()) return listing.h3Index.trim();
  if (mahalleH3?.trim()) return mahalleH3.trim();
  return undefined;
}

/** cells null → filtre yok. h3’ü olmayan ilanlar mahalle kapsamı için tutulur. */
export function filterListingsByCells(
  items: Listing[],
  cells: string[] | null | undefined,
  mahalleH3?: string | null,
): Listing[] {
  if (!cells || cells.length === 0) return items;
  const set = new Set(cells);
  return items.filter((item) => {
    const cell = listingEffectiveH3(item, mahalleH3);
    if (!cell) return true;
    return set.has(cell);
  });
}

export function cellsQueryParam(cells: string[] | null | undefined): string | undefined {
  if (!cells || cells.length === 0) return undefined;
  // URL uzunluğu: ring ~6 → onlarca hücre; güvenli üst sınır
  return cells.slice(0, 120).join(',');
}
