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

/** İlan sahibi belirli bir yanıtı kabul eder (yardımcı seçimi). */
export async function accept(
  listingId: string,
  responseId: string,
): Promise<{ response: ListingResponse; listing: Listing }> {
  const id = encodeURIComponent(listingId);
  const rid = encodeURIComponent(responseId);
  const paths = [
    `/v1/listings/${id}/responses/${rid}/accept`,
    `/v1/listings/${id}/responses/${rid}/owner-accept`,
  ];
  let lastError: unknown;
  for (const path of paths) {
    try {
      return await apiFetch<{ response: ListingResponse; listing: Listing }>(path, {
        method: 'POST',
        body: {},
      });
    } catch (e) {
      lastError = e;
      const msg = e instanceof Error ? e.message : '';
      if (!msg.includes('404') && !msg.toLowerCase().includes('not found')) {
        throw e;
      }
    }
  }
  throw lastError instanceof Error ? lastError : new Error('Kabul uç noktası bulunamadı');
}