/**
 * EAS / production yapılandırması.
 * EXPO_PUBLIC_API_URL → EAS Secrets, .env veya shell ile gelir.
 * Firebase bilinçli olarak yok — yalnızca HTTP snapshot hub (`backend/`).
 */
const appJson = require('./app.json');

const isEasProd =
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
      versionCode: Number(process.env.ANDROID_VERSION_CODE || 1),
      // Lokal geliştirme: HTTP; EAS preview/production: cleartext kapalı
      usesCleartextTraffic: !isEasProd,
    },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL || 'http://127.0.0.1:8787',
      eas: {
        projectId: process.env.EAS_PROJECT_ID || undefined,
      },
    },
    updates: {
      fallbackToCacheTimeout: 0,
    },
  },
};