import * as Network from 'expo-network';
import { useEffect, useState } from 'react';
import { getDb } from '../lib/db';
import { getSession } from '../lib/session';
import { flushPendingDrafts, seedIfEmpty } from '../repository/listingsRepo';
import { flushOutbox, syncMahalle } from '../repository/syncRepo';
import type { Session } from '../types';

export function useAppBootstrap() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        await getDb();
        const s = await getSession();
        if (s.mahalleId) {
          const net = await Network.getNetworkStateAsync();
          const online = !!net.isConnected && net.isInternetReachable !== false;
          if (online) {
            await flushPendingDrafts({
              uid: s.uid,
              displayName: s.displayName,
              mahalleId: s.mahalleId,
            });
            await flushOutbox();
            await syncMahalle(s.mahalleId);
          }
          await seedIfEmpty(s.mahalleId);
        }
        if (!alive) return;
        setSession(s);
        setReady(true);
      } catch (e) {
        if (!alive) return;
        setError(e instanceof Error ? e.message : 'Başlatılamadı');
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  return { ready, session, setSession, error };
}
