import type { Listing, ListingStatus, ListingType } from '../types';
import { apiFetch } from './apiClient';
import {
  emptyOkSchema,
  listingSchema,
  mahalleListingsResponseSchema,
} from './schemas';

export type MahalleListingsQuery = {
  status?: ListingStatus | 'active';
  q?: string;
  type?: ListingType;
  limit?: number;
  offset?: number;
  /** Virgülle ayrılmış H3 hücreleri — sunucu filtre */
  cells?: string;
};

export type MahalleListingsPage = {
  items: Listing[];
  total: number;
  limit: number;
  offset: number;
};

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
  h3Index?: string;
  visibilityRadiusMeters?: number;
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
  if (query.cells?.trim()) params.set('cells', query.cells.trim());
  const qs = params.toString();
  const path = `/v1/mahalle/${encodeURIComponent(mahalleId)}/listings${qs ? `?${qs}` : ''}`;

  const data = await apiFetch(path, { schema: mahalleListingsResponseSchema });
  if (Array.isArray(data)) {
    return { items: data, total: data.length, limit: data.length, offset: 0 };
  }
  return {
    items: data.items,
    total: data.total,
    limit: data.limit,
    offset: data.offset ?? query.offset ?? 0,
  };
}

export async function create(mahalleId: string, body: CreateListingBody): Promise<Listing> {
  return apiFetch(`/v1/mahalle/${encodeURIComponent(mahalleId)}/listings`, {
    method: 'POST',
    body,
    schema: listingSchema,
  });
}

export async function getById(listingId: string): Promise<Listing> {
  return apiFetch(`/v1/listings/${encodeURIComponent(listingId)}`, {
    schema: listingSchema,
  });
}

export type PatchListingBody = {
  status?: ListingStatus;
  actorId?: string;
  title?: string;
  description?: string;
  imageUri?: string | null;
};

export async function patch(listingId: string, body: PatchListingBody): Promise<Listing> {
  return apiFetch(`/v1/listings/${encodeURIComponent(listingId)}`, {
    method: 'PATCH',
    body,
    schema: listingSchema,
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
  await apiFetch(`/v1/listings/${encodeURIComponent(listingId)}`, {
    method: 'DELETE',
    schema: emptyOkSchema,
  });
}
