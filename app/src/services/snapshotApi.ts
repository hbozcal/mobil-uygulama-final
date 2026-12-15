import type { MahalleSnapshot } from '../types';
import { apiFetch } from './apiClient';
import { mahalleSnapshotSchema } from './schemas';

export async function getSnapshot(mahalleId: string): Promise<MahalleSnapshot> {
  return apiFetch(`/v1/mahalle/${encodeURIComponent(mahalleId)}/snapshot`, {
    schema: mahalleSnapshotSchema,
  });
}

export async function putSnapshot(
  mahalleId: string,
  snap: MahalleSnapshot,
): Promise<MahalleSnapshot> {
  return apiFetch(`/v1/mahalle/${encodeURIComponent(mahalleId)}/snapshot`, {
    method: 'PUT',
    body: snap,
    schema: mahalleSnapshotSchema,
  });
}
