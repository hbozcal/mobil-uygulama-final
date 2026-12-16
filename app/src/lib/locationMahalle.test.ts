import { beforeEach, describe, expect, it, vi } from 'vitest';

import {
  matchDeviceToNeighborhood,
  resolveNeighborhoodFromDevice,
} from './locationMahalle';
import type { Neighborhood } from '../types';

const hasServicesEnabledAsync = vi.fn();
const getForegroundPermissionsAsync = vi.fn();
const requestForegroundPermissionsAsync = vi.fn();
const getCurrentPositionAsync = vi.fn();
const reverseGeocodeAsync = vi.fn();

vi.mock('expo-location', () => ({
  hasServicesEnabledAsync: (...args: unknown[]) => hasServicesEnabledAsync(...args),
  getForegroundPermissionsAsync: (...args: unknown[]) => getForegroundPermissionsAsync(...args),
  requestForegroundPermissionsAsync: (...args: unknown[]) =>
    requestForegroundPermissionsAsync(...args),
  getCurrentPositionAsync: (...args: unknown[]) => getCurrentPositionAsync(...args),
  reverseGeocodeAsync: (...args: unknown[]) => reverseGeocodeAsync(...args),
  Accuracy: { Balanced: 3 },
}));

vi.mock('@komsukapisi/core', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@komsukapisi/core')>();
  return {
    ...actual,
    roundLatLng: (lat: number, lng: number) => ({ lat, lng }),
  };
});

vi.mock('../i18n', () => ({
  t: (key: string, vars?: Record<string, string | number>) =>
    vars ? `${key}:${JSON.stringify(vars)}` : key,
}));

const catalog: Neighborhood[] = [
  {
    id: 'yesiltepe',
    name: 'Yeşiltepe',
    city: 'Ankara',
    district: 'Çankaya',
    h3Index: 'abc',
  },
  {
    id: 'cicek',
    name: 'Çiçek',
    city: 'Ankara',
    district: 'Keçiören',
    h3Index: 'def',
  },
];

describe('locationMahalle', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    hasServicesEnabledAsync.mockResolvedValue(true);
    getForegroundPermissionsAsync.mockResolvedValue({ status: 'granted', canAskAgain: true });
    getCurrentPositionAsync.mockResolvedValue({
      coords: { latitude: 39.9, longitude: 32.8 },
    });
  });

  it('uses asked.canAskAgain for deniedForever', async () => {
    getForegroundPermissionsAsync.mockResolvedValue({ status: 'denied', canAskAgain: true });
    requestForegroundPermissionsAsync.mockResolvedValue({
      status: 'denied',
      canAskAgain: false,
    });
    const r = await resolveNeighborhoodFromDevice(catalog);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('deniedForever');
  });

  it('returns timeout when reverseGeocodeAsync throws', async () => {
    reverseGeocodeAsync.mockRejectedValue(new Error('geo fail'));
    const r = await resolveNeighborhoodFromDevice(catalog);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('timeout');
  });

  it('matches neighborhood by district/name candidates', async () => {
    reverseGeocodeAsync.mockResolvedValue([
      { district: 'Yeşiltepe', city: 'Ankara', subregion: 'Çankaya', name: 'Yeşiltepe' },
    ]);
    const r = await resolveNeighborhoodFromDevice(catalog);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.neighborhood.id).toBe('yesiltepe');
  });

  it('does not verify the first mahalle when only the ilçe matches', async () => {
    reverseGeocodeAsync.mockResolvedValue([
      { district: 'Kadıköy', subregion: 'Kadıköy', city: 'İstanbul', region: 'İstanbul' },
    ]);
    const kadikoy: Neighborhood[] = [
      { id: 'caferaga', name: 'Caferağa', city: 'İstanbul', district: 'Kadıköy', h3Index: '1' },
      { id: 'moda', name: 'Moda', city: 'İstanbul', district: 'Kadıköy', h3Index: '2' },
    ];
    const r = await resolveNeighborhoodFromDevice(kadikoy);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('noMatch');
  });

  it('picks the named mahalle inside a shared district', async () => {
    reverseGeocodeAsync.mockResolvedValue([
      { district: 'Moda', subregion: 'Kadıköy', city: 'İstanbul', name: 'Moda Caddesi' },
    ]);
    const kadikoy: Neighborhood[] = [
      { id: 'caferaga', name: 'Caferağa', city: 'İstanbul', district: 'Kadıköy', h3Index: '1' },
      { id: 'moda', name: 'Moda', city: 'İstanbul', district: 'Kadıköy', h3Index: '2' },
    ];
    const r = await resolveNeighborhoodFromDevice(kadikoy);
    expect(r.ok).toBe(true);
    if (r.ok) expect(r.neighborhood.id).toBe('moda');
  });

  it('does not guess first city mahalle on city-only hint', async () => {
    reverseGeocodeAsync.mockResolvedValue([
      { city: 'Ankara', region: 'Ankara', district: undefined, name: undefined },
    ]);
    const r = await resolveNeighborhoodFromDevice(catalog);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.reason).toBe('noMatch');
  });

  it('matchDeviceToNeighborhood returns mismatch with found neighborhood', async () => {
    reverseGeocodeAsync.mockResolvedValue([
      { district: 'Çiçek', city: 'Ankara', subregion: 'Keçiören', name: 'Çiçek' },
    ]);
    const r = await matchDeviceToNeighborhood(catalog[0], catalog);
    expect(r.ok).toBe(false);
    if (!r.ok) {
      expect(r.reason).toBe('mismatch');
      expect(r.neighborhood?.id).toBe('cicek');
    }
  });

  it('matchDeviceToNeighborhood exact id succeeds', async () => {
    reverseGeocodeAsync.mockResolvedValue([
      { district: 'Yeşiltepe', city: 'Ankara', subregion: 'Çankaya', name: 'Yeşiltepe' },
    ]);
    const r = await matchDeviceToNeighborhood(catalog[0], catalog);
    expect(r.ok).toBe(true);
  });
});
