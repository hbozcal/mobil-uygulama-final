import Constants from 'expo-constants';

type Extra = {
  apiUrl?: string;
  syncUrl?: string;
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

const DEFAULT_BASE = 'http://127.0.0.1:8787';

/** Mobil REST API kökü (`/v1` öneki apiClient’ta eklenir). */
export function getApiBaseUrl(): string {
  const fromEnv = process.env.EXPO_PUBLIC_API_URL?.trim();
  const fromExtra = extra().apiUrl?.trim();
  const url = fromEnv || fromExtra || DEFAULT_BASE;
  return url.replace(/\/$/, '');
}

/**
 * Sync hub ile aynı host’u kullan: önce SYNC_URL, yoksa API_URL / extra.
 */
export function getEffectiveApiBaseUrl(): string {
  const fromSync =
    process.env.EXPO_PUBLIC_SYNC_URL?.trim() || extra().syncUrl?.trim();
  if (fromSync) return fromSync.replace(/\/$/, '');
  return getApiBaseUrl();
}

export function isApiConfigured(): boolean {
  return getApiBaseUrl().length > 0;
}