import { describe, expect, it } from 'vitest';
import { buildInboxThreads } from './inboxThreadsModel';
import { countUnseenResponses } from './lastSeenResponses';
import type { Listing, ListingResponse } from '../types';

const owner = 'u_owner';
const helper = 'u_helper';

function listing(partial: Partial<Listing> & { id: string }): Listing {
  return {
    type: 'need',
    title: partial.title ?? 'Listing',
    description: '',
    status: 'open',
    authorId: owner,
    authorName: 'Owner',
    mahalleId: 'm1',
    createdAt: 1,
    updatedAt: 1,
    ...partial,
  };
}

function resp(
  partial: Partial<ListingResponse> & {
    id: string;
    listingId: string;
    fromUserId: string;
    createdAt: number;
  },
): ListingResponse {
  return {
    fromUserName: 'X',
    message: partial.message ?? 'msg',
    kind: partial.kind ?? 'reply',
    updatedAt: partial.createdAt,
    ...partial,
  };
}

describe('countUnseenResponses', () => {
  it('counts only peer replies after lastSeen', () => {
    const rows = [
      resp({ id: '1', listingId: 'l1', fromUserId: helper, createdAt: 100, message: 'a' }),
      resp({ id: '2', listingId: 'l1', fromUserId: owner, createdAt: 200, message: 'b' }),
      resp({ id: '3', listingId: 'l1', fromUserId: helper, createdAt: 300, message: 'c' }),
      resp({
        id: '4',
        listingId: 'l1',
        fromUserId: helper,
        createdAt: 400,
        kind: 'accept',
        message: 'ok',
      }),
    ];
    expect(countUnseenResponses(rows, owner, 150)).toBe(1);
    expect(countUnseenResponses(rows, owner, undefined)).toBe(2);
  });
});

describe('buildInboxThreads', () => {
  it('includes owner and accepted helper threads with last message', () => {
    const listings = [
      listing({ id: 'l1', title: 'Help needed' }),
      listing({ id: 'l2', title: 'Other' }),
    ];
    const responses = [
      resp({ id: 'r1', listingId: 'l1', fromUserId: helper, createdAt: 10, message: 'help' }),
      resp({
        id: 'r2',
        listingId: 'l1',
        fromUserId: helper,
        createdAt: 20,
        kind: 'accept',
        message: 'accepted',
      }),
      resp({ id: 'r3', listingId: 'l1', fromUserId: owner, createdAt: 30, message: 'thanks' }),
    ];
    const asOwner = buildInboxThreads(owner, listings, responses, {});
    expect(asOwner).toHaveLength(1);
    expect(asOwner[0].lastMessage).toBe('thanks');
    expect(asOwner[0].role).toBe('owner');
    expect(asOwner[0].unread).toBe(1);

    const asHelper = buildInboxThreads(helper, listings, responses, {});
    expect(asHelper).toHaveLength(1);
    expect(asHelper[0].role).toBe('helper');
    expect(asHelper[0].unread).toBe(0);
  });
});
