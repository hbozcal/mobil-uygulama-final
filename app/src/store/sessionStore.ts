import { create } from 'zustand';
import { getSession, updateSession } from '../lib/session';
import { subscribeSession } from '../lib/sessionBus';
import type { Session } from '../types';

type SessionStore = {
  session: Session | null;
  hydrated: boolean;
  hydrate: () => Promise<Session>;
  patch: (partial: Partial<Session>) => Promise<Session>;
  setLocal: (session: Session) => void;
};

let busBound = false;

export const useSessionStore = create<SessionStore>((set) => ({
  session: null,
  hydrated: false,

  setLocal: (session) => set({ session, hydrated: true }),

  hydrate: async () => {
    if (!busBound) {
      busBound = true;
      subscribeSession((session) => {
        useSessionStore.getState().setLocal(session);
      });
    }
    const session = await getSession();
    set({ session, hydrated: true });
    return session;
  },

  patch: async (partial) => {
    const next = await updateSession(partial);
    set({ session: next, hydrated: true });
    return next;
  },
}));

/** Bileşenlerde kısa kullanım */
export function useSession(): Session | null {
  return useSessionStore((s) => s.session);
}

export function useSessionUid(): string {
  return useSessionStore((s) => s.session?.uid ?? '');
}

export function useSessionProfile(): {
  uid: string;
  displayName: string;
  mahalleId: string | null;
} {
  return useSessionStore((s) => ({
    uid: s.session?.uid ?? '',
    displayName: s.session?.displayName ?? 'Komşu',
    mahalleId: s.session?.mahalleId ?? null,
  }));
}
