import { NEIGHBORHOODS } from '../data/neighborhoods';
import { t } from '../i18n';
import type { Neighborhood, Session } from '../types';
import { GEO } from './geoPolicy';
import { matchDeviceToNeighborhood } from './locationMahalle';
import { loadNeighborhoodsWithFallback } from './neighborhoods';
import { reportSilent } from './reportError';

export type VerifyMahalleResult =
  | { ok: true; neighborhood: Neighborhood }
  | {
      ok: false;
      reason: 'noMahalle' | 'timeout' | 'mismatch' | 'denied' | 'other';
      message: string;
      neighborhood?: Neighborhood;
      placeHint?: string;
    };

/** İsteğe bağlı konum doğrulama — oturumdaki mahalleyi GPS ile eşler. */
export async function verifySessionMahalleWithGps(
  session: Session,
  fallbackName?: string,
): Promise<VerifyMahalleResult> {
  const mid = session.mahalleId;
  if (!mid) {
    return { ok: false, reason: 'noMahalle', message: t('mahalleSec.locUnknown') };
  }
  try {
    const catalog = await loadNeighborhoodsWithFallback();
    const fromCatalog =
      catalog.find((n) => n.id === mid) ?? NEIGHBORHOODS.find((n) => n.id === mid);
    const neighborhood: Neighborhood | null =
      fromCatalog ??
      (session.city && session.district
        ? {
            id: mid,
            name: fallbackName || mid,
            city: session.city,
            district: session.district,
            h3Index: session.h3Index ?? '',
          }
        : null);
    if (!neighborhood) {
      return { ok: false, reason: 'noMahalle', message: t('mahalleSec.locUnknown') };
    }
    const result = await matchDeviceToNeighborhood(neighborhood, catalog);
    if (result.ok) {
      return { ok: true, neighborhood: result.neighborhood };
    }
    if (result.reason === 'mismatch' && result.neighborhood) {
      return {
        ok: false,
        reason: 'mismatch',
        message: result.message,
        neighborhood: result.neighborhood,
        placeHint: result.placeHint,
      };
    }
    if (result.reason === 'denied' || result.reason === 'deniedForever') {
      return { ok: false, reason: 'denied', message: result.message };
    }
    if (result.reason === 'timeout') {
      return { ok: false, reason: 'timeout', message: result.message };
    }
    return { ok: false, reason: 'other', message: result.message };
  } catch (e) {
    reportSilent(e, { where: 'verifyMahalleSession' });
    return { ok: false, reason: 'timeout', message: t('mahalleSec.locTimeout') };
  }
}

export function verifiedSessionPatch(n: Neighborhood): Partial<Session> {
  return {
    mahalleId: n.id,
    mahalleVerified: true,
    city: n.city,
    district: n.district,
    h3Index: n.h3Index,
    browseRadiusMeters: GEO.BASE_RADIUS_M,
    radiusTier: 1,
  };
}
