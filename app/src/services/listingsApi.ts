import { apiFetch } from './apiClient';
import type { Listing, ListingStatus, ListingType } from '../types';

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
  status?: ListingStatus | 'active',
): Promise<Listing[]> {
  const qs = status ? `?status=${encodeURIComponent(status)}` : '';
  return apiFetch<Listing[]>(
    `/v1/mahalle/${encodeURIComponent(mahalleId)}/listings${qs}`,
  );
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

export async function patchStatus(
  listingId: string,
  body: { status: ListingStatus; actorId: string },
): Promise<Listing> {
  return apiFetch<Listing>(`/v1/listings/${encodeURIComponent(listingId)}`, {
    method: 'PATCH',
    body,
  });
}