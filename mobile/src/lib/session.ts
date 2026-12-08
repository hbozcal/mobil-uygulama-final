import * as Network from 'expo-network';
import type { Session } from '../types';
import { createSession, patchSession } from '../services/mobileApi';
import { metaGet, metaSet } from './db';

const KEY = 'session_v1';

export async function getSession(): Promise<Session> {
  const raw = await metaGet(KEY);
  if (raw) return JSON.parse(raw) as Session;

  let session: Session = {
    uid: `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
    displayName: 'Komşu',
    mahalleId: null,
  };

  try {
    const net = await Network.getNetworkStateAsync();
    const online = !!net.isConnected && net.isInternetReachable !== false;
    if (online) {
      const remote = await createSession({ displayName: session.displayName });
      session = {
        uid: remote.uid,
        displayName: remote.displayName,
        mahalleId: remote.mahalleId,
      };
    }
  } catch {
    // offline lokal
  }

  await metaSet(KEY, JSON.stringify(session));
  return session;
}

export async function updateSession(patch: Partial<Session>): Promise<Session> {
  const current = await getSession();
  const next = { ...current, ...patch };
  await metaSet(KEY, JSON.stringify(next));
  try {
    const net = await Network.getNetworkStateAsync();
    if (net.isConnected && net.isInternetReachable !== false) {
      await patchSession(next.uid, {
        displayName: next.displayName,
        mahalleId: next.mahalleId,
      });
    }
  } catch {
    // best-effort
  }
  return next;
}
