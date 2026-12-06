/**
 * Firebase / Firestore — cihazlar arası senkron.
 * Yapılandırma: app/.env içindeki EXPO_PUBLIC_FIREBASE_* veya app.json extra.
 * Yoksa HTTP sync hub (EXPO_PUBLIC_SYNC_URL) veya lokal AsyncStorage demosu.
 */
import { FirebaseApp, getApp, getApps, initializeApp } from 'firebase/app';
import { Auth, getAuth, signInAnonymously } from 'firebase/auth';
import { Firestore, getFirestore } from 'firebase/firestore';
import { getFirebaseEnvConfig } from './syncConfig';

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

let app: FirebaseApp | null = null;
let db: Firestore | null = null;
let auth: Auth | null = null;
let authReady: Promise<void> | null = null;

export function getFirebaseConfig(): FirebaseConfig | null {
  return getFirebaseEnvConfig();
}

export function isFirebaseConfigured() {
  return !!getFirebaseConfig();
}

export function getFirebaseApp(): FirebaseApp | null {
  const config = getFirebaseConfig();
  if (!config) return null;
  if (app) return app;
  app = getApps().length ? getApp() : initializeApp(config);
  return app;
}

export function getFirestoreDb(): Firestore | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!db) db = getFirestore(firebaseApp);
  return db;
}

function getFirebaseAuth(): Auth | null {
  const firebaseApp = getFirebaseApp();
  if (!firebaseApp) return null;
  if (!auth) auth = getAuth(firebaseApp);
  return auth;
}

/** Anonim oturum — güvenlik kuralları auth isterse. */
export async function ensureFirebaseAuth(): Promise<void> {
  if (!isFirebaseConfigured()) return;
  if (!authReady) {
    authReady = (async () => {
      const a = getFirebaseAuth();
      if (!a) return;
      if (!a.currentUser) {
        await signInAnonymously(a);
      }
    })();
  }
  await authReady;
}
