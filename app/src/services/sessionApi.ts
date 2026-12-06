import { apiFetch } from './apiClient';
import type { Session } from '../types';

export type ApiSession = Session & { updatedAt?: number };

export async function createSession(body: {
  displayName?: string;
  mahalleId?: string | null;
}): Promise<ApiSession> {
  return apiFetch<ApiSession>('/v1/session', { method: 'POST', body });
}

export async function patchSession(
  uid: string,
  body: { displayName?: string; mahalleId?: string | null },
): Promise<ApiSession> {
  return apiFetch<ApiSession>(`/v1/session/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    body,
  });
}