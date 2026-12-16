import { roundLatLng } from '@komsukapisi/core';
import * as Location from 'expo-location';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { t } from '../i18n';
import type { Neighborhood } from '../types';
import { withTimeout } from './withTimeout';

export type LocationResolveResult =
  | { ok: true; neighborhood: Neighborhood; source: 'gps'; placeHint: string }
  | { ok: false; reason: 'servicesOff' | 'denied' | 'deniedForever' | 'timeout' | 'noMatch'; message: string };

/** GPS + reverse-geocode toplam üst sınırı (donma/takılma önleme). */
const LOCATION_BUDGET_MS = 12_000;

function normalizeTr(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/\s*mahallesi?\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** İlçe/şehir adı mahalle sayılmaz; tam ad veya ayrı kelime dizisi olarak geçmeli. */
function mahalleNameHit(name: string, candidates: string[]): boolean {
  const nameN = normalizeTr(name);
  if (nameN.length < 3) return false;
  return candidates.some((c) => {
    if (c.length < 3) return false;
    if (c === nameN) return true;
    return ` ${c} `.includes(` ${nameN} `);
  });
}

function sameNormalizedPlace(a: Neighborhood, b: Neighborhood): boolean {
  return (
    normalizeTr(a.name) === normalizeTr(b.name) &&
    normalizeTr(a.district || '') === normalizeTr(b.district || '') &&
    normalizeTr(a.city) === normalizeTr(b.city)
  );
}

function pickNamedNeighborhood(
  list: Neighborhood[],
  candidates: string[],
): Neighborhood | null {
  const hits = list.filter((n) => mahalleNameHit(n.name, candidates));
  if (hits.length === 0) return null;
  if (hits.length === 1) return hits[0];
  const first = hits[0];
  if (hits.every((n) => sameNormalizedPlace(n, first))) {
    return [...hits].sort((a, b) => a.id.localeCompare(b.id))[0];
  }
  return null;
}

async function resolveNeighborhoodFromDeviceInner(
  catalog: Neighborhood[],
): Promise<LocationResolveResult> {
  const services = await Location.hasServicesEnabledAsync();
  if (!services) {
    return {
      ok: false,
      reason: 'servicesOff',
      message: t('mahalleSec.locServicesOff'),
    };
  }

  const current = await Location.getForegroundPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const asked = await Location.requestForegroundPermissionsAsync();
    status = asked.status;
    if (status !== 'granted') {
      const forever = asked.canAskAgain === false;
      return {
        ok: false,
        reason: forever ? 'deniedForever' : 'denied',
        message: forever ? t('mahalleSec.locDeniedForever') : t('mahalleSec.locDenied'),
      };
    }
  }

  let position: Location.LocationObject;
  try {
    position = await withTimeout(
      Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      }),
      8_000,
      'position-timeout',
    );
  } catch {
    return {
      ok: false,
      reason: 'timeout',
      message: t('mahalleSec.locTimeout'),
    };
  }

  // Ham GPS saklanmaz; ~100 m yuvarlanıp yalnız reverse-geocode için kullanılır.
  const { lat, lng } = roundLatLng(
    position.coords.latitude,
    position.coords.longitude,
  );
  let places: Location.LocationGeocodedAddress[];
  try {
    places = await withTimeout(
      Location.reverseGeocodeAsync({
        latitude: lat,
        longitude: lng,
      }),
      6_000,
      'geocode-timeout',
    );
  } catch {
    return {
      ok: false,
      reason: 'timeout',
      message: t('mahalleSec.locTimeout'),
    };
  }
  const place = places[0];
  const hintParts = [
    place?.district,
    place?.subregion,
    place?.city,
    place?.region,
  ].filter(Boolean) as string[];
  const placeHint = hintParts.join(' · ') || t('mahalleSec.locUnknown');

  const candidates = [
    place?.district,
    place?.subregion,
    place?.city,
    place?.name,
  ]
    .filter(Boolean)
    .map((x) => normalizeTr(String(x)));

  const list = catalog.length > 0 ? catalog : NEIGHBORHOODS;
  const picked = pickNamedNeighborhood(list, candidates);
  if (picked) {
    return { ok: true, neighborhood: picked, source: 'gps', placeHint };
  }

  // İlçe veya yalnız şehir eşleşmesi yanlış mahalleyi doğrular → noMatch
  return {
    ok: false,
    reason: 'noMatch',
    message: t('mahalleSec.locNoMatch', { hint: placeHint }),
  };
}

/** Platform reverse-geocode → listedeki mahalleyle eşle (tam koordinat saklanmaz). */
export async function resolveNeighborhoodFromDevice(
  catalog: Neighborhood[] = NEIGHBORHOODS,
): Promise<LocationResolveResult> {
  try {
    return await withTimeout(
      resolveNeighborhoodFromDeviceInner(catalog),
      LOCATION_BUDGET_MS,
      'location-budget',
    );
  } catch {
    return {
      ok: false,
      reason: 'timeout',
      message: t('mahalleSec.locTimeout'),
    };
  }
}

/**
 * Seçili mahalleyi cihaz konumuyla doğrula.
 * Eşleşirse verified; farklı mahalle bulunursa mismatch döner (çağıran karar verir).
 */
export async function matchDeviceToNeighborhood(
  expected: Neighborhood,
  catalog: Neighborhood[] = NEIGHBORHOODS,
): Promise<
  | { ok: true; match: 'exact'; neighborhood: Neighborhood; placeHint: string }
  | {
      ok: false;
      reason: 'servicesOff' | 'denied' | 'deniedForever' | 'timeout' | 'noMatch' | 'mismatch';
      message: string;
      neighborhood?: Neighborhood;
      placeHint?: string;
    }
> {
  const result = await resolveNeighborhoodFromDevice(catalog);
  if (!result.ok) {
    return { ok: false, reason: result.reason, message: result.message };
  }
  if (result.neighborhood.id === expected.id) {
    return {
      ok: true,
      match: 'exact',
      neighborhood: result.neighborhood,
      placeHint: result.placeHint,
    };
  }
  const samePlace =
    normalizeTr(result.neighborhood.city) === normalizeTr(expected.city) &&
    normalizeTr(result.neighborhood.district) === normalizeTr(expected.district) &&
    normalizeTr(result.neighborhood.name) === normalizeTr(expected.name);
  if (samePlace) {
    return {
      ok: true,
      match: 'exact',
      neighborhood: expected,
      placeHint: result.placeHint,
    };
  }
  return {
    ok: false,
    reason: 'mismatch',
    message: t('mahalleSec.locMismatch', {
      found: result.neighborhood.name,
      expected: expected.name,
    }),
    neighborhood: result.neighborhood,
    placeHint: result.placeHint,
  };
}
