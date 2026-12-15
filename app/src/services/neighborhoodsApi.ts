import type { Neighborhood } from '../types';
import type { ApiSession } from './sessionApi';
import { apiFetch } from './apiClient';
import { neighborhoodSchema, verifyNeighborhoodSchema } from './schemas';

export async function listNeighborhoods(): Promise<Neighborhood[]> {
  return apiFetch('/v1/neighborhoods', { schema: neighborhoodSchema.array() });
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
  return apiFetch('/v1/neighborhoods/verify', {
    method: 'POST',
    body: {
      mahalleId: body.mahalleId,
      inviteCode: body.inviteCode.trim(),
    },
    auth: true,
    schema: verifyNeighborhoodSchema,
  });
}
