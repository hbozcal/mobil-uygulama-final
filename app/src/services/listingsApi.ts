import { apiFetch } from './apiClient';
import { normalizeStatus } from '../lib/status';
import type { Listing, ListingStatus, ListingType } from '../types';

export type MahalleListingsQuery = {
  status?: ListingStatus | 'active';
  q?: string;
  type?: ListingType;
  limit?: number;
  offset?: number;
};

export type MahalleListingsPage = {
  items: Listing[];
  total: number;
  limit: number;
  offset: number;
};

function mapListingRow(raw: Listing): Listing {
  return { ...raw, status: normalizeStatus(raw.status) };
}

export type CreateListingBody = {
  id?: string;
  type: ListingType;
  title: string;
  description: string;
  authorId: string;
  authorName: string;
  imageUri?: string | null;
  createdAt?: number;
  updatedAt?: number;
};

export async function listByMahalle(
  mahalleId: string,
  query: MahalleListingsQuery = {},
): Promise<MahalleListingsPage> {
  const params = new URLSearchParams();
  if (query.status) params.set('status', query.status);
  if (query.q?.trim()) params.set('q', query.q.trim());
  if (query.type) params.set('type', query.type);
  if (query.limit != null) params.set('limit', String(query.limit));
  if (query.offset != null) params.set('offset', String(query.offset));
  const qs = params.toString();
  const path = `/v1/mahalle/${encodeURIComponent(mahalleId)}/listings${qs ? `?${qs}` : ''}`;

  const data = await apiFetch<Listing[] | MahalleListingsPage>(path);
  if (Array.isArray(data)) {
    const items = data.map(mapListingRow);
    return { items, total: items.length, limit: items.length, offset: 0 };
  }
  const items = (data.items ?? []).map(mapListingRow);
  return {
    items,
    total: data.total ?? items.length,
    limit: data.limit ?? items.length,
    offset: data.offset ?? query.offset ?? 0,
  };
}

export async function create(mahalleId: string, body: CreateListingBody): Promise<Listing> {
  return apiFetch<Listing>(`/v1/mahalle/${encodeURIComponent(mahalleId)}/listings`, {
    method: 'POST',
    body,
  });
}

export async function getById(listingId: string): Promise<Listing> {
  return apiFetch<Listing>(`/v1/listings/${encodeURIComponent(listingId)}`);
}

export type PatchListingBody = {
  status?: ListingStatus;
  actorId?: string;
  title?: string;
  description?: string;
  imageUri?: string | null;
};

export async function patch(
  listingId: string,
  body: PatchListingBody,
): Promise<Listing> {
  return apiFetch<Listing>(`/v1/listings/${encodeURIComponent(listingId)}`, {
    method: 'PATCH',
    body,
  });
}

export async function patchStatus(
  listingId: string,
  body: { status: ListingStatus; actorId: string },
): Promise<Listing> {
  return patch(listingId, body);
}

export async function patchFields(
  listingId: string,
  body: { title?: string; description?: string; imageUri?: string | null },
): Promise<Listing> {
  return patch(listingId, body);
}

export async function remove(listingId: string): Promise<void> {
  await apiFetch<void>(`/v1/listings/${encodeURIComponent(listingId)}`, {
    method: 'DELETE',
  });
}