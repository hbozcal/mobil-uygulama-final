import type { Session } from '../types';

type SessionListener = (session: Session) => void;

const listeners = new Set<SessionListener>();

export function subscribeSession(listener: SessionListener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function emitSession(session: Session): void {
  for (const listener of listeners) {
    try {
      listener(session);
    } catch {
      // abone hatası oturumu bozmasın
    }
  }
}
