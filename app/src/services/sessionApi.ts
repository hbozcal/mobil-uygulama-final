import type { Session } from '../types';
import { apiFetch } from './apiClient';
import { apiSessionSchema } from './schemas';

export type ApiSession = Session & {
  updatedAt?: number;
  mahalleVerified?: boolean;
};

export async function createSession(body: {
  displayName?: string;
  mahalleId?: string | null;
  uid?: string;
}): Promise<ApiSession> {
  return apiFetch('/v1/session', {
    method: 'POST',
    body,
    auth: false,
    schema: apiSessionSchema,
  });
}

export async function patchSession(
  uid: string,
  body: {
    displayName?: string;
    mahalleId?: string | null;
    displayNameSet?: boolean;
    mahalleVerified?: boolean;
  },
): Promise<ApiSession> {
  return apiFetch(`/v1/session/${encodeURIComponent(uid)}`, {
    method: 'PATCH',
    body,
    schema: apiSessionSchema,
  });
}

export async function putPushToken(
  uid: string,
  body: { token: string; platform: 'android' | 'ios' | string },
): Promise<ApiSession> {
  return apiFetch(`/v1/session/${encodeURIComponent(uid)}/push-token`, {
    method: 'PUT',
    body,
    schema: apiSessionSchema,
  });
}

export async function deletePushToken(uid: string): Promise<ApiSession> {
  return apiFetch(`/v1/session/${encodeURIComponent(uid)}/push-token`, {
    method: 'DELETE',
    schema: apiSessionSchema,
  });
}
