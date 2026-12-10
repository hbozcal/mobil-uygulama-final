import { roundLatLng } from '@komsukapisi/core';
import * as Location from 'expo-location';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import type { Neighborhood } from '../types';

export type LocationResolveResult =
  | { ok: true; neighborhood: Neighborhood; source: 'gps'; placeHint: string }
  | { ok: false; reason: 'servicesOff' | 'denied' | 'deniedForever' | 'timeout' | 'noMatch'; message: string };

function normalizeTr(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/\s*mahallesi?\s*/gi, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** Platform reverse-geocode → listedeki mahalleyle eşle (tam koordinat saklanmaz). */
export async function resolveNeighborhoodFromDevice(): Promise<LocationResolveResult> {
  const services = await Location.hasServicesEnabledAsync();
  if (!services) {
    return {
      ok: false,
      reason: 'servicesOff',
      message: 'Cihazının konum servisi kapalı.',
    };
  }

  const current = await Location.getForegroundPermissionsAsync();
  let status = current.status;
  if (status !== 'granted') {
    const asked = await Location.requestForegroundPermissionsAsync();
    status = asked.status;
    if (status !== 'granted') {
      return {
        ok: false,
        reason: current.canAskAgain === false ? 'deniedForever' : 'denied',
        message:
          current.canAskAgain === false
            ? "Konum izni kapalı. Ayarlar'dan açabilir veya mahalleni elle seçebilirsin."
            : 'Konum izni verilmedi. Mahalleni elle seçebilirsin.',
      };
    }
  }

  let position: Location.LocationObject;
  try {
    position = await Location.getCurrentPositionAsync({
      accuracy: Location.Accuracy.Balanced,
    });
  } catch {
    return {
      ok: false,
      reason: 'timeout',
      message: 'Mahallen bulunamadı. Tekrar dene veya elle seç.',
    };
  }

  // Ham GPS saklanmaz; ~100 m yuvarlanıp yalnız reverse-geocode için kullanılır.
  const { lat, lng } = roundLatLng(
    position.coords.latitude,
    position.coords.longitude,
  );
  const places = await Location.reverseGeocodeAsync({
    latitude: lat,
    longitude: lng,
  });
  const place = places[0];
  const hintParts = [
    place?.district,
    place?.subregion,
    place?.city,
    place?.region,
  ].filter(Boolean) as string[];
  const placeHint = hintParts.join(' · ') || 'Bilinmeyen konum';

  const candidates = [
    place?.district,
    place?.subregion,
    place?.city,
    place?.name,
  ]
    .filter(Boolean)
    .map((x) => normalizeTr(String(x)));

  for (const n of NEIGHBORHOODS) {
    const nameN = normalizeTr(n.name);
    const distN = normalizeTr(n.district || '');
    const cityN = normalizeTr(n.city);
    if (
      candidates.some(
        (c) =>
          c.includes(nameN) ||
          nameN.includes(c) ||
          (distN && (c.includes(distN) || distN.includes(c))),
      )
    ) {
      return { ok: true, neighborhood: n, source: 'gps', placeHint };
    }
    if (candidates.some((c) => c.includes(cityN)) && candidates.some((c) => c.length > 2)) {
      continue;
    }
  }

  // Şehir eşleşen ilk mahalle önerisi
  for (const n of NEIGHBORHOODS) {
    const cityN = normalizeTr(n.city);
    if (candidates.some((c) => c.includes(cityN) || cityN.includes(c))) {
      return { ok: true, neighborhood: n, source: 'gps', placeHint };
    }
  }

  return {
    ok: false,
    reason: 'noMatch',
    message: `Konum alındı (${placeHint}) ama listede mahalle eşleşmedi. Elle seç.`,
  };
}
