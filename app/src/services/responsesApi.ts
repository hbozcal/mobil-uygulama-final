import { apiFetch } from './apiClient';
import type { Listing, ListingResponse } from '../types';

export type CreateResponseBody = {
  id?: string;
  fromUserId: string;
  fromUserName: string;
  message: string;
  kind?: ListingResponse['kind'];
  createdAt?: number;
  updatedAt?: number;
};

export async function list(listingId: string): Promise<ListingResponse[]> {
  return apiFetch<ListingResponse[]>(
    `/v1/listings/${encodeURIComponent(listingId)}/responses`,
  );
}

export async function create(
  listingId: string,
  body: CreateResponseBody,
): Promise<{ response: ListingResponse; listing: Listing }> {
  return apiFetch<{ response: ListingResponse; listing: Listing }>(
    `/v1/listings/${encodeURIComponent(listingId)}/responses`,
    { method: 'POST', body },
  );
}