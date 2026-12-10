import type { Listing, ListingResponse } from '../types';
import { countUnseenResponses } from './lastSeenResponses';

export type InboxThread = {
  listingId: string;
  listingTitle: string;
  lastMessage: string;
  lastAt: number;
  role: 'owner' | 'helper';
  unread: number;
};

function groupByListing(responses: ListingResponse[]): Map<string, ListingResponse[]> {
  const map = new Map<string, ListingResponse[]>();
  for (const r of responses) {
    const list = map.get(r.listingId);
    if (list) list.push(r);
    else map.set(r.listingId, [r]);
  }
  return map;
}

/** Saf yardımcı — test edilebilir (RN/DB yok). */
export function buildInboxThreads(
  uid: string,
  listings: Listing[],
  responses: ListingResponse[],
  lastSeen: Record<string, number>,
): InboxThread[] {
  const byListing = groupByListing(responses);
  const threads: InboxThread[] = [];

  for (const listing of listings) {
    const resps = byListing.get(listing.id) ?? [];
    const accept = resps.find((r) => r.kind === 'accept');
    const isOwner = listing.authorId === uid;
    const isHelper = !!accept && accept.fromUserId === uid;
    if (!isOwner && !isHelper) continue;

    const peerIds = accept
      ? new Set([listing.authorId, accept.fromUserId])
      : null;
    const threadMsgs = peerIds
      ? resps.filter(
          (r) =>
            peerIds.has(r.fromUserId) &&
            (r.kind === 'reply' || r.kind === 'accept'),
        )
      : resps.filter((r) => r.kind === 'reply');

    if (threadMsgs.length === 0) continue;

    const last = threadMsgs.reduce((a, b) =>
      Number(a.createdAt) >= Number(b.createdAt) ? a : b,
    );

    threads.push({
      listingId: listing.id,
      listingTitle: listing.title,
      lastMessage: last.message,
      lastAt: Number(last.createdAt),
      role: isOwner ? 'owner' : 'helper',
      unread: isOwner
        ? countUnseenResponses(resps, uid, lastSeen[listing.id])
        : 0,
    });
  }

  return threads.sort((a, b) => b.lastAt - a.lastAt);
}

export function unreadMapForOwned(
  uid: string,
  owned: Listing[],
  responses: ListingResponse[],
  lastSeen: Record<string, number>,
): Record<string, number> {
  const byListing = groupByListing(responses);
  const out: Record<string, number> = {};
  for (const item of owned) {
    if (item.status === 'completed') continue;
    const resps = byListing.get(item.id) ?? [];
    const n = countUnseenResponses(resps, uid, lastSeen[item.id]);
    if (n > 0) out[item.id] = n;
  }
  return out;
}
