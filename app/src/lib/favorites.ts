import { getListingRow } from '../repository/listingsStore';
import type { Listing } from '../types';
import { metaGet, metaSet } from './db';
import { reportSilent } from './reportError';

const META_KEY = 'favorite_listing_ids';

export async function getFavoriteIdSet(): Promise<Set<string>> {
  const raw = await metaGet(META_KEY);
  if (!raw) return new Set();
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return new Set();
    return new Set(parsed.filter((x): x is string => typeof x === 'string'));
  } catch (e) {
    reportSilent(e, { where: 'favorites.getFavoriteIdSet' });
    return new Set();
  }
}

export async function isFavoriteListing(id: string): Promise<boolean> {
  const set = await getFavoriteIdSet();
  return set.has(id);
}

/** Yerel favori; true = eklendi, false = kaldırıldı */
export async function toggleFavoriteListing(id: string): Promise<boolean> {
  const set = await getFavoriteIdSet();
  if (set.has(id)) {
    set.delete(id);
    await metaSet(META_KEY, JSON.stringify([...set]));
    return false;
  }
  set.add(id);
  await metaSet(META_KEY, JSON.stringify([...set]));
  return true;
}

export async function listFavoriteListings(favIds?: Set<string>): Promise<Listing[]> {
  const ids = favIds ?? (await getFavoriteIdSet());
  const rows: Listing[] = [];
  for (const id of ids) {
    const row = await getListingRow(id);
    if (row) rows.push(row);
  }
  return rows.sort((a, b) => b.createdAt - a.createdAt);
}