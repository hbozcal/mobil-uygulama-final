import { createSession, patchSession } from '../services/sessionApi';
import { isOnline } from '../repository/syncRepo';
import { metaGet, metaSet } from './db';
import type { Session } from '../types';

const KEY = 'session_v1';

function uid() {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function pushSessionToApi(session: Session): Promise<void> {
  if (!(await isOnline())) return;
  try {
    await patchSession(session.uid, {
      displayName: session.displayName,
      mahalleId: session.mahalleId,
    });
  } catch (e) {
    const msg = e instanceof Error ? e.message : '';
    if (msg.includes('bulunamadı') || msg.includes('404')) {
      try {
        const created = await createSession({
          displayName: session.displayName,
          mahalleId: session.mahalleId,
        });
        if (created.uid !== session.uid) {
          await metaSet(KEY, JSON.stringify({ ...session, uid: created.uid }));
        }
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
