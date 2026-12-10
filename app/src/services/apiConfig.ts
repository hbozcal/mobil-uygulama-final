import Constants from 'expo-constants';
import { z } from 'zod';
import { AppError } from '../lib/errors';
import { httpUrlSchema } from './schemas';

const extraSchema = z
  .object({
    apiUrl: z.string().optional(),
    syncUrl: z.string().optional(),
  })
  .passthrough();

const DEFAULT_BASE = 'http://127.0.0.1:8787';

function readExtra(): z.infer<typeof extraSchema> {
  const raw = Constants.expoConfig?.extra ?? {};
  const parsed = extraSchema.safeParse(raw);
  return parsed.success ? parsed.data : {};
}

function normalizeBase(url: string): string {
  return url.trim().replace(/\/$/, '');
}

function assertHttpUrl(url: string, label: string): string {
  const parsed = httpUrlSchema.safeParse(url);
  if (!parsed.success) {
    throw new AppError('INVALID_RESPONSE', {
      message: `${label} geçersiz: ${url}`,
      details: parsed.error.issues,
    });
  }
  return normalizeBase(parsed.data);
}

/**
 * Mobil REST API kökü.
 * Öncelik: EXPO_PUBLIC_API_URL → app.json extra.apiUrl → yerel varsayılan.
 */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  const fromExtra = readExtra().apiUrl?.trim();
  const url = fromEnv || fromExtra || DEFAULT_BASE;
  try {
    return assertHttpUrl(url, 'API_URL');
  } catch {
    // Geliştirmede bozuk env uygulamayı tamamen kilitlemesin; varsayılana düş
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[apiConfig] geçersiz API_URL, varsayılan kullanılıyor:', url);
      return DEFAULT_BASE;
    }
    throw new AppError('INVALID_RESPONSE', {
      message: `API_URL geçersiz: ${url}. EXPO_PUBLIC_API_URL veya extra.apiUrl düzeltin.`,
    });
  }
}

/**
 * Sync hub: EXPO_PUBLIC_SYNC_URL / extra.syncUrl, yoksa API tabanı.
 */
export function getEffectiveApiBaseUrl(): string {
  const fromSync =
    process.env.EXPO_PUBLIC_SYNC_URL?.trim() || readExtra().syncUrl?.trim();
  if (fromSync) {
    try {
      return assertHttpUrl(fromSync, 'SYNC_URL');
    } catch {
      if (typeof __DEV__ !== 'undefined' && __DEV__) {
        console.warn('[apiConfig] geçersiz SYNC_URL, API tabanına düşülüyor:', fromSync);
        return getApiBaseUrl();
      }
      throw new AppError('INVALID_RESPONSE', {
        message: `SYNC_URL geçersiz: ${fromSync}`,
      });
    }
  }
  return getApiBaseUrl();
}

export function isApiConfigured(): boolean {
  try {
    return getApiBaseUrl().length > 0;
  } catch {
    return false;
  }
}

/** Açılışta çağrılabilir — prod’da hatalı env’i erken gösterir */
export function validateApiConfigOrThrow(): void {
  getApiBaseUrl();
  getEffectiveApiBaseUrl();
}
