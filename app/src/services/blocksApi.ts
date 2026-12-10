import { apiFetch } from './apiClient';
import { blockEntrySchema, okSchema } from './schemas';

export type BlockEntry = {
  blockedUid: string;
  createdAt: number;
};

export async function listBlocks(): Promise<BlockEntry[]> {
  return apiFetch('/v1/blocks', { method: 'GET', auth: true, schema: blockEntrySchema.array() });
}

export async function blockUser(blockedUid: string): Promise<BlockEntry> {
  return apiFetch('/v1/blocks', {
    method: 'POST',
    body: { blockedUid },
    schema: blockEntrySchema,
  });
}

export async function unblockUser(blockedUid: string): Promise<{ ok: boolean }> {
  return apiFetch(`/v1/blocks/${encodeURIComponent(blockedUid)}`, {
    method: 'DELETE',
    schema: okSchema,
  });
}
