import type { Listing, ListingResponse, MahalleSnapshot } from '../types';
import { mergeStatus, normalizeStatus } from './status';

/**
 * Çakışma çözümü (hocanın kısıtı):
 * - Durum asla geriye gitmez (open < responded < completed)
 * - Yanıtlar id ile birleşir (kayıp yok)
 * - Aynı alana eşzamanlı yazımda updatedAt büyük olan meta kazanır; durum yine max rank
 */
export function mergeListing(a: Listing, b: Listing): Listing {
  const status = mergeStatus(normalizeStatus(a.status), normalizeStatus(b.status));
  const newer = (a.updatedAt ?? a.createdAt) >= (b.updatedAt ?? b.createdAt) ? a : b;
  return {
    ...newer,
    status,
    // Oluşturma zamanı erken olan korunur
    createdAt: Math.min(a.createdAt, b.createdAt),
    updatedAt: Math.max(a.updatedAt ?? a.createdAt, b.updatedAt ?? b.createdAt),
    imageUri: newer.imageUri ?? a.imageUri ?? b.imageUri ?? null,
  };
}

export function mergeListings(local: Listing[], remote: Listing[]): Listing[] {
  const map = new Map<string, Listing>();
  for (const item of local) {
    map.set(item.id, { ...item, status: normalizeStatus(item.status) });
  }
  for (const item of remote) {
    const prev = map.get(item.id);
    const next = { ...item, status: normalizeStatus(item.status) };
    map.set(item.id, prev ? mergeListing(prev, next) : next);
  }
  return [...map.values()].sort((x, y) => y.createdAt - x.createdAt);
}

export function mergeResponses(
  local: ListingResponse[],
  remote: ListingResponse[],
): ListingResponse[] {
  const map = new Map<string, ListingResponse>();
  for (const r of [...local, ...remote]) {
    const prev = map.get(r.id);
    if (!prev || (r.updatedAt ?? r.createdAt) >= (prev.updatedAt ?? prev.createdAt)) {
      map.set(r.id, r);
    }
  }
  return [...map.values()].sort((a, b) => a.createdAt - b.createdAt);
}

export function mergeSnapshots(a: MahalleSnapshot, b: MahalleSnapshot): MahalleSnapshot {
  if (a.mahalleId !== b.mahalleId) {
    throw new Error('Mahalle uyuşmazlığı');
  }
  return {
    mahalleId: a.mahalleId,
    listings: mergeListings(a.listings, b.listings),
    responses: mergeResponses(a.responses, b.responses),
    revisedAt: Math.max(a.revisedAt, b.revisedAt, Date.now()),
  };
}
