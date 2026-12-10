/**
 * Play / EAS üretim yapılandırması.
 * EXPO_PUBLIC_* EAS Secrets veya .env ile gelir.
 */
const appJson = require('./app.json');

const isProd =
  process.env.EAS_BUILD_PROFILE === 'production' ||
  process.env.EAS_BUILD_PROFILE === 'preview';

module.exports = {
  expo: {
    ...appJson.expo,
    version: appJson.expo.version || '1.0.0',
    runtimeVersion: {
      policy: 'appVersion',
    },
    android: {
      ...appJson.expo.android,
      versionCode: Number(process.env.ANDROID_VERSION_CODE || 2),
      // Play: üretimde HTTPS sync; cleartext yalnızca lokal demoda
      usesCleartextTraffic: !isProd,
    },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL || '',
      syncUrl: process.env.EXPO_PUBLIC_SYNC_URL || '',
      firebaseApiKey: process.env.EXPO_PUBLIC_FIREBASE_API_KEY || '',
      firebaseAuthDomain: process.env.EXPO_PUBLIC_FIREBASE_AUTH_DOMAIN || '',
      firebaseProjectId: process.env.EXPO_PUBLIC_FIREBASE_PROJECT_ID || '',
      firebaseStorageBucket: process.env.EXPO_PUBLIC_FIREBASE_STORAGE_BUCKET || '',
      firebaseMessagingSenderId: process.env.EXPO_PUBLIC_FIREBASE_MESSAGING_SENDER_ID || '',
      firebaseAppId: process.env.EXPO_PUBLIC_FIREBASE_APP_ID || '',
      // DSN yalnızca env'den; sahte değer koyma (JS init: src/lib/sentry.ts)
      sentryDsn:
        process.env.EXPO_PUBLIC_SENTRY_DSN || process.env.SENTRY_DSN || '',
      eas: {
        projectId: process.env.EAS_PROJECT_ID || undefined,
      },
    },
    updates: {
      fallbackToCacheTimeout: 0,
      // EAS Update: projectId set edildikten sonra URL otomatik; kanal eas.json profilinde
      url: process.env.EAS_UPDATE_URL || undefined,
      requestHeaders: process.env.EAS_UPDATE_CHANNEL
        ? { 'expo-channel-name': process.env.EAS_UPDATE_CHANNEL }
        : undefined,
    },
  },
};
