import { metaGet, metaSet } from './db';
import type { Session } from '../types';

const KEY = 'session_v1';

function uid() {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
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
  return session;
}

export async function updateSession(patch: Partial<Session>): Promise<Session> {
  const current = await getSession();
  const next = { ...current, ...patch };
  await metaSet(KEY, JSON.stringify(next));
  return next;
}
