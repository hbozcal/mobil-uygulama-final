import { mergeStatus, normalizeStatus } from './status';
import type { Listing, ListingResponse, MahalleSnapshot } from './types';

/**
 * Çakışma çözümü (hocanın kısıtı):
 * - Durum asla geriye gitmez (open < responded < completed)
 * - Yanıtlar id ile birleşir (kayıp yok)
 * - Aynı alana eşzamanlı yazımda updatedAt büyük olan meta kazanır; durum yine max rank
 */
function keepWithdrawn(raw: string | null | undefined): boolean {
  return raw === 'withdrawn';
}

/** Geri çekilmiş ilan açık/yanıtlandı olarak dirilmez. */
function listingStatusForMerge(raw: string): Listing['status'] {
  if (keepWithdrawn(raw)) return 'withdrawn' as Listing['status'];
  return normalizeStatus(raw);
}

export function mergeListing(a: Listing, b: Listing): Listing {
  const aT = a.updatedAt ?? a.createdAt;
  const bT = b.updatedAt ?? b.createdAt;
  const newer = aT >= bT ? a : b;
  if (keepWithdrawn(a.status) || keepWithdrawn(b.status)) {
    return {
      ...newer,
      status: 'withdrawn' as Listing['status'],
      createdAt: Math.min(a.createdAt, b.createdAt),
      updatedAt: Math.max(aT, bT),
      imageUri: newer.imageUri ?? a.imageUri ?? b.imageUri ?? null,
    };
  }
  const status = mergeStatus(normalizeStatus(a.status), normalizeStatus(b.status));
  return {
    ...newer,
    status,
    // Oluşturma zamanı erken olan korunur
    createdAt: Math.min(a.createdAt, b.createdAt),
    updatedAt: Math.max(aT, bT),
    imageUri: newer.imageUri ?? a.imageUri ?? b.imageUri ?? null,
  };
}

export function mergeListings(local: Listing[], remote: Listing[]): Listing[] {
  const map = new Map<string, Listing>();
  for (const item of local) {
    map.set(item.id, { ...item, status: listingStatusForMerge(String(item.status)) });
  }
  for (const item of remote) {
    const prev = map.get(item.id);
    const next = { ...item, status: listingStatusForMerge(String(item.status)) };
    map.set(item.id, prev ? mergeListing(prev, next) : next);
  }
  return [...map.values()].sort((x, y) => y.createdAt - x.createdAt);
}

const RESPONSE_KIND_RANK: Record<string, number> = {
  reply: 0,
  accept: 1,
  complete: 2,
};

function mergeResponseKind(
  a: ListingResponse['kind'] | undefined,
  b: ListingResponse['kind'] | undefined,
): ListingResponse['kind'] {
  const ra = RESPONSE_KIND_RANK[a ?? 'reply'] ?? 0;
  const rb = RESPONSE_KIND_RANK[b ?? 'reply'] ?? 0;
  return ra >= rb ? (a ?? 'reply') : (b ?? 'reply');
}

export function mergeResponse(a: ListingResponse, b: ListingResponse): ListingResponse {
  const aT = a.updatedAt ?? a.createdAt;
  const bT = b.updatedAt ?? b.createdAt;
  // Eşit zamanda sonraki (b) meta kazanır — önceki mergeResponses davranışı
  const newer = bT >= aT ? b : a;
  return {
    ...newer,
    kind: mergeResponseKind(a.kind, b.kind),
    createdAt: Math.min(a.createdAt, b.createdAt),
    updatedAt: Math.max(aT, bT),
  };
}

export function mergeResponses(
  local: ListingResponse[],
  remote: ListingResponse[],
): ListingResponse[] {
  const map = new Map<string, ListingResponse>();
  for (const r of [...local, ...remote]) {
    const prev = map.get(r.id);
    map.set(r.id, prev ? mergeResponse(prev, r) : r);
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
