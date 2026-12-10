/**
 * Konum / yarıçap / H3 politikası
 * — Sahibinden tarzı seçim (şehir→ilçe→mahalle)
 * — Görünürlük tabanı 2500 m; yanıtsız süre dolunca 5000 m
 * — Uber tarzı altıgen (H3) hücre indeksi ile hızlı komşu sorgusu
 */

export const GEO = {
  /** İlk görünürlük / tarama yarıçapı */
  BASE_RADIUS_M: 2500,
  /** Yanıtsız süre sonrası */
  EXPANDED_RADIUS_M: 5000,
  /** Açık ilanda yanıt yoksa genişleme eşiği (48 saat) */
  EXPAND_AFTER_MS: 48 * 60 * 60 * 1000,
  /**
   * H3 çözünürlük ~8 ≈ 0.46 km kenar; 2.5 km için ring ~4–6 hücre.
   * Gerçek h3-js bağlanana kadar yerel hex ızgara aynı rolü görür.
   */
  H3_RES: 8,
  /**
   * GPS ondalık basamak (3 ≈ ~111 m). Ham koordinat saklanmaz/gönderilmez;
   * reverse-geocode ve hücre hesabından önce yuvarlanır.
   */
  COORD_DECIMALS: 3,
} as const;

/** Gizlilik tabanı: lat/lng’yi ~100 m çözünürlüğe indir. */
export function roundLatLng(
  lat: number,
  lng: number,
  decimals: number = GEO.COORD_DECIMALS,
): { lat: number; lng: number } {
  const f = 10 ** decimals;
  return {
    lat: Math.round(lat * f) / f,
    lng: Math.round(lng * f) / f,
  };
}

export type RadiusTier = 1 | 2;

export function radiusMetersForTier(tier: RadiusTier): number {
  return tier === 2 ? GEO.EXPANDED_RADIUS_M : GEO.BASE_RADIUS_M;
}

/** Açık + yanıtsız + süre doldu → genişlet */
export function shouldExpandVisibility(opts: {
  status: string;
  createdAt: number;
  responseCount: number;
  now?: number;
}): boolean {
  if (opts.status !== 'open') return false;
  if (opts.responseCount > 0) return false;
  const now = opts.now ?? Date.now();
  return now - opts.createdAt >= GEO.EXPAND_AFTER_MS;
}

export function effectiveVisibilityRadiusM(opts: {
  status: string;
  createdAt: number;
  responseCount: number;
  explicitRadius?: number | null;
  now?: number;
}): number {
  if (opts.explicitRadius && opts.explicitRadius > 0) return opts.explicitRadius;
  return shouldExpandVisibility(opts) ? GEO.EXPANDED_RADIUS_M : GEO.BASE_RADIUS_M;
}
