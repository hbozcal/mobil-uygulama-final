import Constants from 'expo-constants';

type Extra = {
  syncUrl?: string;
  firebaseApiKey?: string;
  firebaseAuthDomain?: string;
  firebaseProjectId?: string;
  firebaseStorageBucket?: string;
  firebaseMessagingSenderId?: string;
  firebaseAppId?: string;
};

function extra(): Extra {
  return (Constants.expoConfig?.extra ?? {}) as Extra;
}

/** Paylaşımlı HTTP sync hub (backend/). Örn. http://192.168.1.10:8787 */
export function getSyncUrl(): string | null {
  const fromEnv = process.env.EXPO_PUBLIC_SYNC_URL?.trim();
  const fromExtra = extra().syncUrl?.trim();
  const url = fromEnv || fromExtra || '';
  if (!url) return null;
  return url.replace(/\/$/, '');
}

export function getFirebaseEnvConfig() {
  const e = extra();
  const apiKey =
    process.env.EXPO_PUBLIC_FIREBASE_API_KEY?.trim() || e.firebaseApiKey?.trim() || '';
  const authDomain =
    process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN?.trim() || e.firebaseAuthDomain?.trim() || '';
  const projectId =
    process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID?.trim() || e.firebaseProjectId?.trim() || '';
  const storageBucket =
    process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET?.trim() ||
    e.firebaseStorageBucket?.trim() ||
    '';
  const messagingSenderId =
    process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID?.trim() ||
    e.firebaseMessagingSenderId?.trim() ||
    '';
  const appId = process.env.EXPO_PUBLIC_FIREBASE_APP_ID?.trim() || e.firebaseAppId?.trim() || '';

  if (!apiKey || !projectId || !appId) return null;
  return {
    apiKey,
    authDomain: authDomain || `${projectId}.firebaseapp.com`,
    projectId,
    storageBucket: storageBucket || `${projectId}.appspot.com`,
    messagingSenderId: messagingSenderId || '0',
    appId,
  };
}

export type SyncBackendKind = 'firebase' | 'http' | 'local';

export function getSyncBackendKind(): SyncBackendKind {
  if (getFirebaseEnvConfig()) return 'firebase';
  if (getSyncUrl()) return 'http';
  return 'local';
}
