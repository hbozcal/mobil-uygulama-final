import { NEIGHBORHOODS, normalizeNeighborhood } from '../data/neighborhoods';
import { listNeighborhoods } from '../services/neighborhoodsApi';
import type { Neighborhood } from '../types';
import { reportSilent } from './reportError';

/** API mahalle listesi; hata veya boş yanıtta yerel sabit liste. */
export async function loadNeighborhoodsWithFallback(): Promise<Neighborhood[]> {
  try {
    const remote = await listNeighborhoods();
    if (remote.length > 0) {
      return remote.map((n) =>
        normalizeNeighborhood({
          ...n,
          district: (n as Neighborhood).district || 'Merkez',
        }),
      );
    }
  } catch (e) {
    reportSilent(e, { where: 'neighborhoods.loadNeighborhoodsWithFallback' });
  }
  return NEIGHBORHOODS;
}