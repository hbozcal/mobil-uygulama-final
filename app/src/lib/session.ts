import { getApiBaseUrl } from '../services/apiConfig';
import { createSession, patchSession } from '../services/sessionApi';
import { isOnline } from '../repository/syncRepo';
import { metaGet, metaSet } from './db';
import type { Session } from '../types';

const KEY = 'session_v1';

function uid() {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function needsDisplayNameSetup(session: Session): boolean {
  if (session.displayNameSet) return false;
  const name = session.displayName?.trim() ?? '';
  return name.length < 2 || name === 'Komşu';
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
    });
    const next = mergeApiSession(session, created);
    await metaSet(KEY, JSON.stringify(next));
    return next;
  } catch {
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
        });
        const next = mergeApiSession(withToken, created);
        await metaSet(KEY, JSON.stringify(next));
      } catch {
        // offline / hub yok
      }
      return;
    }
  }
}

export async function getSession(): Promise<Session> {
  const raw = await metaGet(KEY);
  if (raw) return JSON.parse(raw) as Session;
  const session: Session = {
    uid: uid(),
    displayName: 'Komşu',
    mahalleId: null,
  };
  await metaSet(KEY, JSON.stringify(session));
  void pushSessionToApi(session);
  return session;
}

export async function updateSession(patch: Partial<Session>): Promise<Session> {
  const current = await getSession();
  const next = { ...current, ...patch };
  await metaSet(KEY, JSON.stringify(next));
  void pushSessionToApi(next);
  return next;
}

export async function mergeAndStoreApiSession(fromApi: Session): Promise<Session> {
  const current = await getSession();
  const next = mergeApiSession(current, fromApi);
  await metaSet(KEY, JSON.stringify(next));
  void pushSessionToApi(next);
  return next;
}