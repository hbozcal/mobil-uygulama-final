import type { Listing, ListingResponse, ListingStatus, Neighborhood, Session } from '../types';
import { apiFetch } from './api';

export async function createSession(input: {
  displayName?: string;
  mahalleId?: string | null;
}): Promise<Session & { updatedAt?: number }> {
  return apiFetch('/v1/session', { method: 'POST', body: input });
}

export async function patchSession(
  uid: string,
  patch: { displayName?: string; mahalleId?: string | null },
): Promise<Session> {
  return apiFetch(`/v1/session/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    body: patch,
  });
}

export async function listNeighborhoods(): Promise<Neighborhood[]> {
  return apiFetch('/v1/neighborhoods');
}

export async function listListings(
  mahalleId: string,
  status: 'active' | 'open' | 'responded' | 'completed' | 'all' = 'active',
): Promise<Listing[]> {
  const q = status === 'all' ? '' : `?status=${status}`;
  return apiFetch(`/v1/mahalle/${encodeURIComponent(mahalleId)}/listings${q}`);
}

export async function createListing(input: {
  mahalleId: string;
  type: 'need' | 'offer';
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  id?: string;
  imageUri?: string | null;
}): Promise<Listing> {
  const { mahalleId, ...body } = input;
  return apiFetch(`/v1/mahalle/${encodeURIComponent(mahalleId)}/listings`, {
    method: 'POST',
    body,
  });
}

export async function getListing(id: string): Promise<Listing> {
  return apiFetch(`/v1/listings/${encodeURIComponent(id)}`);
}

export async function patchListingStatus(
  id: string,
  status: ListingStatus,
  actorId: string,
): Promise<Listing> {
  return apiFetch(`/v1/listings/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    body: { status, actorId },
  });
}

export async function listResponses(listingId: string): Promise<ListingResponse[]> {
  return apiFetch(`/v1/listings/${encodeURIComponent(listingId)}/responses`);
}

export async function createResponse(input: {
  listingId: string;
  fromUserId: string;
  fromUserName: string;
  message: string;
  kind?: ListingResponse['kind'];
  id?: string;
}): Promise<{ listing: Listing; response: ListingResponse }> {
  const { listingId, ...body } = input;
  return apiFetch(`/v1/listings/${encodeURIComponent(listingId)}/responses`, {
    method: 'POST',
    body,
  });
}

export async function getSnapshot(mahalleId: string) {
  return apiFetch<{
    mahalleId: string;
    listings: Listing[];
    responses: ListingResponse[];
    revisedAt: number;
  } | null>(`/v1/mahalle/${encodeURIComponent(mahalleId)}/snapshot`);
}
