import { NEIGHBORHOODS } from '../data/neighborhoods';
import { listNeighborhoods } from '../services/neighborhoodsApi';
import type { Neighborhood } from '../types';

/** API mahalle listesi; hata veya boş yanıtta yerel sabit liste. */
export async function loadNeighborhoodsWithFallback(): Promise<Neighborhood[]> {
  try {
    const remote = await listNeighborhoods();
    if (remote.length > 0) return remote;
  } catch {
    // yerel liste
  }
  return NEIGHBORHOODS;
}