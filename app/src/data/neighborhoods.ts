import { latLngToCell } from '../lib/h3Grid';
import { GEO } from '../lib/geoPolicy';
import type { Neighborhood } from '../types';
import { TURKEY_PROVINCES } from './turkeyProvinces';

function slugTr(s: string): string {
  return s
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** İl merkezi için varsayılan Merkez / Merkez mahalle (81 il kapsaması). */
export function provinceFallbackNeighborhood(city: string): Neighborhood | null {
  const p = TURKEY_PROVINCES.find((x) => x.name === city);
  if (!p) return null;
  return N(
    `tr-${slugTr(city)}-merkez`,
    'Merkez',
    'Merkez',
    p.name,
    p.lat,
    p.lng,
  );
}

/**
 * Sahibinden tarzı hiyerarşi: şehir → ilçe → mahalle.
 * lat/lng yaklaşık merkez (tam adres değil); h3Index türetilir.
 */
function N(
  id: string,
  name: string,
  district: string,
  city: string,
  lat: number,
  lng: number,
): Neighborhood {
  return {
    id,
    name,
    district,
    city,
    lat,
    lng,
    h3Index: latLngToCell(lat, lng, GEO.H3_RES),
  };
}

export const NEIGHBORHOODS: Neighborhood[] = [
  // İstanbul / Kadıköy
  N('ist-kadikoy-caferaga', 'Caferağa', 'Kadıköy', 'İstanbul', 40.988, 29.025),
  N('ist-kadikoy-moda', 'Moda', 'Kadıköy', 'İstanbul', 40.984, 29.026),
  N('ist-kadikoy-fenerbahce', 'Fenerbahçe', 'Kadıköy', 'İstanbul', 40.974, 29.043),
  // İstanbul / Beşiktaş
  N('ist-besiktas-levent', 'Levent', 'Beşiktaş', 'İstanbul', 41.081, 29.012),
  N('ist-besiktas-etiler', 'Etiler', 'Beşiktaş', 'İstanbul', 41.079, 29.033),
  // İstanbul / Üsküdar (demo Yeşiltepe → gerçekçi ilçe)
  N('yesiltepe', 'Yeşiltepe', 'Üsküdar', 'İstanbul', 41.025, 29.035),
  // Ankara / Çankaya
  N('ank-cankaya-bahcelievler', 'Bahçelievler', 'Çankaya', 'Ankara', 39.92, 32.825),
  N('ank-cankaya-cicek', 'Çiçek Mahallesi', 'Çankaya', 'Ankara', 39.915, 32.84),
  N('cicek', 'Çiçek', 'Çankaya', 'Ankara', 39.914, 32.841),
  // İzmir / Karşıyaka
  N('izm-karsiyaka-bostanli', 'Bostanlı', 'Karşıyaka', 'İzmir', 38.462, 27.098),
  N('sahil', 'Sahil Sitesi', 'Karşıyaka', 'İzmir', 38.455, 27.11),
  // Bursa / Nilüfer
  N('bur-nilufer-gorukle', 'Görükle', 'Nilüfer', 'Bursa', 40.222, 28.87),
  // Antalya / Muratpaşa
  N('ant-muratpasa-meltem', 'Meltem', 'Muratpaşa', 'Antalya', 36.887, 30.705),
  // Adana / Seyhan
  N('ada-seyhan-guzelyali', 'Güzelyalı', 'Seyhan', 'Adana', 36.985, 35.3),
];

/** Her zaman 81 il (detaylı mahalle + diğer iller). */
export function listCities(_list: Neighborhood[] = NEIGHBORHOODS): string[] {
  return TURKEY_PROVINCES.map((p) => p.name).sort((a, b) =>
    a.localeCompare(b, 'tr'),
  );
}

export function listDistricts(
  city: string,
  list: Neighborhood[] = NEIGHBORHOODS,
): string[] {
  const fromData = [
    ...new Set(
      list.filter((n) => n.city === city).map((n) => n.district || 'Merkez'),
    ),
  ];
  if (fromData.length === 0) return ['Merkez'];
  return fromData.sort((a, b) => a.localeCompare(b, 'tr'));
}

export function listMahalle(
  city: string,
  district: string,
  list: Neighborhood[] = NEIGHBORHOODS,
): Neighborhood[] {
  const rows = list
    .filter(
      (n) =>
        n.city === city && (n.district || 'Merkez') === district,
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'tr'));
  if (rows.length > 0) return rows;
  const fb = provinceFallbackNeighborhood(city);
  return fb && district === 'Merkez' ? [fb] : fb ? [fb] : [];
}

/** API’den gelen düz kaydı hiyerarşiye uydur. */
export function normalizeNeighborhood(n: Neighborhood): Neighborhood {
  const district = n.district?.trim() || 'Merkez';
  const lat = n.lat;
  const lng = n.lng;
  return {
    ...n,
    district,
    h3Index:
      n.h3Index ||
      (lat != null && lng != null
        ? latLngToCell(lat, lng, GEO.H3_RES)
        : undefined),
  };
}
