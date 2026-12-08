import { apiFetch } from './apiClient';
import type { Neighborhood } from '../types';
import type { ApiSession } from './sessionApi';

export async function listNeighborhoods(): Promise<Neighborhood[]> {
  return apiFetch<Neighborhood[]>('/v1/neighborhoods');
}

export type VerifyNeighborhoodResult = {
  ok: boolean;
  mahalleId: string;
  session?: ApiSession;
};

export async function verifyNeighborhood(body: {
  mahalleId: string;
  inviteCode: string;
}): Promise<VerifyNeighborhoodResult> {
  return apiFetch<VerifyNeighborhoodResult>('/v1/neighborhoods/verify', {
    method: 'POST',
    body: {
      mahalleId: body.mahalleId,
      inviteCode: body.inviteCode.trim(),
    },
    auth: true,
  });
}