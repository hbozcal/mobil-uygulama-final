import { getApiBaseUrl } from '../services/apiConfig';
import { createSession, patchSession } from '../services/sessionApi';
import { isOnline } from '../repository/syncRepo';
import { metaGet, metaSet } from './db';
import { reportSilent } from './reportError';
import { clearAuthToken, getAuthToken, setAuthToken } from './secureSecrets';
import { emitSession } from './sessionBus';
import type { Session } from '../types';
import { t } from '../i18n';

const KEY = 'session_v1';

/** Varsayılan / yer tutucu görünen ad (eski kayıtlarda sabit "Komşu" olabilir). */
export function isPlaceholderDisplayName(name: string | undefined | null): boolean {
  const n = (name ?? '').trim();
  if (n.length < 2) return true;
  if (n === 'Komşu') return true;
  try {
    return n === t('session.defaultDisplayName');
  } catch {
    return false;
  }
}

function uid() {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function needsDisplayNameSetup(session: Session): boolean {
  if (session.displayNameSet) return false;
  return isPlaceholderDisplayName(session.displayName);
}

/** Faz: e-posta doğrulama zorunlu */
export function needsEmailVerification(session: Session): boolean {
  return session.emailVerified !== true;
}

/** Faz: telefon doğrulama zorunlu (numara asla başkasına gösterilmez) */
export function needsPhoneVerification(session: Session): boolean {
  return session.phoneVerified !== true;
}

/** KVKK aydınlatma onayı (Faz 10) */
export function needsKvkkConsent(session: Session): boolean {
  return !session.kvkkAcceptedAt || session.kvkkAcceptedAt < 1;
}

/** Onboarding sırası: KVKK → ad → e-posta → telefon → mahalle */
export function nextOnboardingHref(
  session: Session,
):
  | '/kvkk'
  | '/profil-ad'
  | '/dogrula-email'
  | '/dogrula-telefon'
  | '/mahalle-sec'
  | '/(tabs)' {
  if (needsKvkkConsent(session)) return '/kvkk';
  if (needsDisplayNameSetup(session)) return '/profil-ad';
  if (needsEmailVerification(session)) return '/dogrula-email';
  if (needsPhoneVerification(session)) return '/dogrula-telefon';
  if (!session.mahalleId) return '/mahalle-sec';
  return '/(tabs)';
}

/** SQLite’a yazılmayan alanlar: token (SecureStore), phonePrivate (hiç kalıcı değil). */
function toPublicRecord(session: Session): Omit<Session, 'token' | 'phonePrivate'> {
  const { token: _t, phonePrivate: _p, ...publicPart } = session;
  return publicPart;
}

async function persistSession(session: Session): Promise<void> {
  await metaSet(KEY, JSON.stringify(toPublicRecord(session)));
  if (session.token) await setAuthToken(session.token);
  else await clearAuthToken();
}

async function hydrateFromDisk(): Promise<Session | null> {
  const raw = await metaGet(KEY);
  if (!raw) return null;
  let parsed: Session;
  try {
    parsed = JSON.parse(raw) as Session;
  } catch (e) {
    reportSilent(e, { where: 'session.hydrateFromDisk.parse' });
    return null;
  }
  const hadLegacySecrets = !!(parsed.token || parsed.phonePrivate);
  const token = (await getAuthToken()) ?? parsed.token;
  const next: Session = {
    ...toPublicRecord(parsed),
    ...(token ? { token } : {}),
  };
  // Eski düz metin token/telefon kalıntısını diskten temizle
  if (hadLegacySecrets) {
    await persistSession(next);
  }
  return next;
}

function mergeApiSession(local: Session, fromApi: Session): Session {
  return {
    ...local,
    uid: fromApi.uid ?? local.uid,
    displayName: fromApi.displayName ?? local.displayName,
    mahalleId: fromApi.mahalleId !== undefined ? fromApi.mahalleId : local.mahalleId,
    token: fromApi.token ?? local.token,
    displayNameSet: local.displayNameSet,
    mahalleVerified:
      fromApi.mahalleVerified !== undefined
        ? fromApi.mahalleVerified
        : local.mahalleVerified,
    pushEnabled: local.pushEnabled,
  };
}

export async function ensureSessionToken(): Promise<Session> {
  const session = await getSession();
  if (session.token) return session;
  if (!(await isOnline())) return session;
  if (!getApiBaseUrl()) return session;
  try {
    const created = await createSession({
      displayName: session.displayName,
      mahalleId: session.mahalleId,
      uid: session.uid,
    });
    const next = mergeApiSession(session, created);
    await persistSession(next);
    emitSession(next);
    return next;
  } catch (e) {
    reportSilent(e, { where: 'session.ensureSessionToken' });
    return session;
  }
}

async function pushSessionToApi(session: Session): Promise<void> {
  if (!(await isOnline())) return;
  if (!getApiBaseUrl()) return;
  const withToken = session.token ? session : await ensureSessionToken();
  try {
    await patchSession(withToken.uid, {
      displayName: withToken.displayName,
      mahalleId: withToken.mahalleId,
      displayNameSet: withToken.displayNameSet,
      mahalleVerified: withToken.mahalleVerified,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('bulunamadı') || msg.includes('404')) {
      try {
        const created = await createSession({
          displayName: withToken.displayName,
          mahalleId: withToken.mahalleId,
          uid: withToken.uid,
        });
        const next = mergeApiSession(withToken, created);
        await persistSession(next);
        emitSession(next);
      } catch (err) {
        reportSilent(err, { where: 'session.pushSessionToApi.recreate' });
      }
      return;
    }
    reportSilent(e, { where: 'session.pushSessionToApi' });
  }
}

export async function getSession(): Promise<Session> {
  const existing = await hydrateFromDisk();
  if (existing) return existing;
  const session: Session = {
    uid: uid(),
    // Kalıcı varsayılan; isPlaceholderDisplayName eski kayıtları ve i18n yer tutucuyu tanır
     
    displayName: 'Komşu',
    mahalleId: null,
  };
  await persistSession(session);
  emitSession(session);
  void pushSessionToApi(session);
  return session;
}

export async function updateSession(patch: Partial<Session>): Promise<Session> {
  const current = await getSession();
  // phonePrivate asla kalıcı yazılmaz; yalnızca RAM oturumunda (emit) tutulmaz
  const { phonePrivate: _ignored, ...safePatch } = patch;
  const next: Session = { ...current, ...safePatch };
  delete next.phonePrivate;
  await persistSession(next);
  emitSession(next);
  void pushSessionToApi(next);
  return next;
}

export async function mergeAndStoreApiSession(fromApi: Session): Promise<Session> {
  const current = await getSession();
  const next = mergeApiSession(current, fromApi);
  delete next.phonePrivate;
  await persistSession(next);
  emitSession(next);
  void pushSessionToApi(next);
  return next;
}
