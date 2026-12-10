import { Platform } from 'react-native';
import { reportSilent } from './reportError';

const TOKEN_KEY = 'kk_session_token';

type SecureStoreModule = typeof import('expo-secure-store');

let secureStore: SecureStoreModule | null | undefined;

async function getSecureStore(): Promise<SecureStoreModule | null> {
  if (Platform.OS === 'web') return null;
  if (secureStore !== undefined) return secureStore;
  try {
    secureStore = await import('expo-secure-store');
    return secureStore;
  } catch (e) {
    reportSilent(e, { where: 'secureSecrets.import' });
    secureStore = null;
    return null;
  }
}

function webGet(key: string): string | null {
  try {
    if (typeof sessionStorage === 'undefined') return null;
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function webSet(key: string, value: string): void {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.setItem(key, value);
  } catch {
    /* ignore quota / private mode */
  }
}

function webDel(key: string): void {
  try {
    if (typeof sessionStorage !== 'undefined') sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

/** Bearer token — native SecureStore; web sessionStorage (SQLite’a yazılmaz). */
export async function getAuthToken(): Promise<string | null> {
  const ss = await getSecureStore();
  if (!ss) return webGet(TOKEN_KEY);
  try {
    return await ss.getItemAsync(TOKEN_KEY);
  } catch (e) {
    reportSilent(e, { where: 'secureSecrets.getAuthToken' });
    return null;
  }
}

export async function setAuthToken(token: string): Promise<void> {
  const ss = await getSecureStore();
  if (!ss) {
    webSet(TOKEN_KEY, token);
    return;
  }
  try {
    await ss.setItemAsync(TOKEN_KEY, token);
  } catch (e) {
    reportSilent(e, { where: 'secureSecrets.setAuthToken' });
  }
}

export async function clearAuthToken(): Promise<void> {
  const ss = await getSecureStore();
  if (!ss) {
    webDel(TOKEN_KEY);
    return;
  }
  try {
    await ss.deleteItemAsync(TOKEN_KEY);
  } catch (e) {
    reportSilent(e, { where: 'secureSecrets.clearAuthToken' });
  }
}
