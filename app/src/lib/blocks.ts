import { metaGet, metaSet } from './db';
import * as blocksApi from '../services/blocksApi';
import { isOnline } from '../repository/syncRepo';
import { getApiBaseUrl } from '../services/apiConfig';

const KEY = 'blocked_uids_v1';

export async function getBlockedUidSet(): Promise<Set<string>> {
  const raw = await metaGet(KEY);
  if (!raw) return new Set();
  try {
    const arr = JSON.parse(raw) as string[];
    return new Set(Array.isArray(arr) ? arr : []);
  } catch {
    return new Set();
  }
}

async function persistBlockedUids(uids: Iterable<string>) {
  await metaSet(KEY, JSON.stringify([...uids]));
}

export async function addBlockedUidLocally(uid: string) {
  const set = await getBlockedUidSet();
  set.add(uid);
  await persistBlockedUids(set);
}

export async function syncBlocksFromServer(): Promise<void> {
  if (!(await isOnline()) || !getApiBaseUrl()) return;
  try {
    const rows = await blocksApi.listBlocks();
    await persistBlockedUids(rows.map((r) => r.blockedUid));
  } catch {
    // yerel liste kalır
  }
}

export async function blockUser(blockedUid: string): Promise<void> {
  await addBlockedUidLocally(blockedUid);
  if ((await isOnline()) && getApiBaseUrl()) {
    try {
      await blocksApi.blockUser(blockedUid);
      await syncBlocksFromServer();
    } catch {
      // yerel engel geçerli; sunucu sonra senkron
    }
  }
}

export function filterByBlockedAuthors<T extends { authorId: string }>(
  items: T[],
  blocked: Set<string>,
): T[] {
  if (blocked.size === 0) return items;
  return items.filter((i) => !blocked.has(i.authorId));
}

export function filterBlockedResponses(
  responses: import('../types').ListingResponse[],
  blocked: Set<string>,
) {
  if (blocked.size === 0) return responses;
  return responses.filter((r) => !blocked.has(r.fromUserId));
}