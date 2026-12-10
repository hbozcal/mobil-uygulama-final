/**
 * Opsiyonel Sentry — yalnız DSN tanımlıyken init.
 * EXPO_PUBLIC_SENTRY_DSN (tercih) veya SENTRY_DSN.
 * Sahte DSN koyma; yoksa no-op.
 */

type SentryMod = typeof import('@sentry/react-native');

let sentry: SentryMod | null = null;
let inited = false;

function readDsn(): string {
  const fromPublic = process.env.EXPO_PUBLIC_SENTRY_DSN?.trim() || '';
  const fromPrivate = process.env.SENTRY_DSN?.trim() || '';
  if (fromPublic || fromPrivate) return fromPublic || fromPrivate;
  try {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const Constants = require('expo-constants').default as {
      expoConfig?: { extra?: { sentryDsn?: string } };
    };
    return Constants.expoConfig?.extra?.sentryDsn?.trim() || '';
  } catch {
    return '';
  }
}

function loadSentry(): SentryMod | null {
  if (sentry) return sentry;
  try {
    // Metro paket yoksa build kırılmasın diye try; bağımlılık package.json'da olmalı.
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    sentry = require('@sentry/react-native') as SentryMod;
    return sentry;
  } catch {
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.warn('[sentry] @sentry/react-native yüklü değil; npx expo install @sentry/react-native');
    }
    return null;
  }
}

/** Erken çağır (root layout). DSN yoksa veya paket yoksa sessizce geçer. */
export function initSentry(): boolean {
  if (inited) return true;
  const dsn = readDsn();
  if (!dsn) return false;
  const mod = loadSentry();
  if (!mod) return false;
  mod.init({
    dsn,
    enabled: true,
    debug: typeof __DEV__ !== 'undefined' && __DEV__,
    tracesSampleRate: 0.15,
    enableAutoSessionTracking: true,
  });
  inited = true;
  return true;
}

export function isSentryActive(): boolean {
  return inited;
}

export function captureException(
  err: unknown,
  context?: { tags?: Record<string, string>; extra?: Record<string, unknown> },
): void {
  if (!inited) return;
  const mod = loadSentry();
  if (!mod) return;
  mod.withScope((scope) => {
    if (context?.tags) {
      for (const [k, v] of Object.entries(context.tags)) scope.setTag(k, v);
    }
    if (context?.extra) {
      for (const [k, v] of Object.entries(context.extra)) scope.setExtra(k, v);
    }
    mod.captureException(err);
  });
}
