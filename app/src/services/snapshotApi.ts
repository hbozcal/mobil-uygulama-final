import { apiFetch } from './apiClient';
import type { MahalleSnapshot } from '../types';

export async function getSnapshot(mahalleId: string): Promise<MahalleSnapshot> {
  return apiFetch<MahalleSnapshot>(
    `/v1/mahalle/${encodeURIComponent(mahalleId)}/snapshot`,
  );
}

export async function putSnapshot(
  mahalleId: string,
  snap: MahalleSnapshot,
): Promise<MahalleSnapshot> {
  return apiFetch<MahalleSnapshot>(
    `/v1/mahalle/${encodeURIComponent(mahalleId)}/snapshot`,
    { method: 'PUT', body: snap },
  );
}