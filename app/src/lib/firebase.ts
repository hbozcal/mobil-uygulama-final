/**
 * Firebase entegrasyon noktası (Hafta 3 ajan uzlaşısı).
 * Yapılandırma yoksa uygulama DEMO lokal modda (expo-sqlite) çalışır.
 *
 * Bağlamak için:
 * 1) Firebase Console → proje + Android app (com.hbozcal.komsukapisi)
 * 2) Aşağıdaki config'i doldur
 * 3) `npx expo install firebase`
 * 4) listingsRepo.publishListing içinde remote yazımı aç
 */

export type FirebaseConfig = {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
};

export const firebaseConfig: FirebaseConfig | null = null;

export function isFirebaseConfigured() {
  return !!firebaseConfig?.projectId && !!firebaseConfig?.apiKey;
}
