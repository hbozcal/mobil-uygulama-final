import type { Neighborhood } from '../types';

/** Backend ile aynı seed; API yoksa fallback */
export const NEIGHBORHOODS: Neighborhood[] = [
  { id: 'yesiltepe', name: 'Yeşiltepe', city: 'İstanbul' },
  { id: 'cicek', name: 'Çiçek Mahallesi', city: 'Ankara' },
  { id: 'sahil', name: 'Sahil Sitesi', city: 'İzmir' },
];
