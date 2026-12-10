import AsyncStorage from '@react-native-async-storage/async-storage';
import type { ListingResponse } from '../types';

const STORAGE_KEY = 'komsukapisi:lastSeenResponses';

export type LastSeenMap = Record<string, number>;

export async function loadLastSeenMap(): Promise<LastSeenMap> {
  try {
    const raw = await AsyncStorage.getItem(STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as unknown;
    if (!parsed || typeof parsed !== 'object') return {};
    const out: LastSeenMap = {};
    for (const [k, v] of Object.entries(parsed as Record<string, unknown>)) {
      const n = typeof v === 'number' ? v : Number(v);
      if (k && Number.isFinite(n) && n >= 0) out[k] = n;
    }
    return out;
  } catch {
    return {};
  }
}

export async function markListingResponsesSeen(
  listingId: string,
  seenAt = Date.now(),
): Promise<void> {
  const id = listingId.trim();
  if (!id) return;
  const map = await loadLastSeenMap();
  map[id] = Math.max(map[id] ?? 0, seenAt);
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(map));
}

/** Yanıtlar: sahip dışı, lastSeen sonrası (rozet sayacı). */
export function countUnseenResponses(
  responses: ListingResponse[],
  ownerId: string,
  lastSeen: number | undefined,
): number {
  const since = lastSeen ?? 0;
  return responses.filter(
    (r) =>
      r.fromUserId !== ownerId &&
      r.kind === 'reply' &&
      Number(r.createdAt) > since,
  ).length;
}
