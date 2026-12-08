import { getApiBaseUrl } from '../services/api';

/**
 * Mobil istemci sync backend seçimi.
 *
 * `app/` istemcisinde Firebase opsiyoneldir; `mobile/` bilinçli olarak yalnızca
 * HTTP snapshot hub MVP'sidir (`backend/` port 8787). Firebase eklenmeyecek.
 */
export type SyncBackendKind = 'http';

export function getSyncBackendKind(): SyncBackendKind {
  return 'http';
}

export function getActiveSyncLabel(): string {
  return `HTTP sync (${getApiBaseUrl()})`;
}