import { apiFetch } from './apiClient';

export type BlockEntry = {
  blockedUid: string;
  createdAt: number;
};

export async function listBlocks(): Promise<BlockEntry[]> {
  return apiFetch<BlockEntry[]>('/v1/blocks', { method: 'GET', auth: true });
}

export async function blockUser(blockedUid: string): Promise<BlockEntry> {
  return apiFetch<BlockEntry>('/v1/blocks', {
    method: 'POST',
    body: { blockedUid },
  });
}

export async function unblockUser(blockedUid: string): Promise<{ ok: boolean }> {
  return apiFetch<{ ok: boolean }>(
    `/v1/blocks/${encodeURIComponent(blockedUid)}`,
    { method: 'DELETE' },
  );
}