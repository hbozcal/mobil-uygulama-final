import { apiFetch } from './apiClient';
import type { Neighborhood } from '../types';

export async function listNeighborhoods(): Promise<Neighborhood[]> {
  return apiFetch<Neighborhood[]>('/v1/neighborhoods');
}