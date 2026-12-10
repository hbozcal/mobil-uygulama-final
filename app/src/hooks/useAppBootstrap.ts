import * as Network from 'expo-network';
import { useEffect, useState } from 'react';
import { t } from '../i18n';
import { syncBlocksFromServer } from '../lib/blocks';
import { getDb } from '../lib/db';
import { reportSilent } from '../lib/reportError';
import { softSyncPushToken } from '../lib/push';
import { ensureSessionToken, getSession } from '../lib/session';
import { flushPendingDrafts, seedIfEmpty } from '../repository/listingsRepo';
import { flushOutbox, syncMahalle } from '../repository/syncRepo';
import { getApiBaseUrl, validateApiConfigOrThrow } from '../services/apiConfig';
import type { Session } from '../types';

/** Ağ senkronunu ready sonrasına atar — soğuk açılış kritik yolu kısaltır. */
async function runBackgroundSync(s: Session): Promise<void> {
  if (!s.mahalleId) return;
  try {
    const net = await Network.getNetworkStateAsync();
    const online = !!net.isConnected && net.isInternetReachable !== false;
    if (!online || !getApiBaseUrl()) return;
    try {
      await ensureSessionToken();
    } catch (e) {
      reportSilent(e, { where: 'bootstrap.bg.ensureSessionToken' });
    }
    try {
      await flushPendingDrafts({
        uid: s.uid,
        displayName: s.displayName,
        mahalleId: s.mahalleId,
      });
      await flushOutbox();
      await syncBlocksFromServer();
      await syncMahalle(s.mahalleId);
      void softSyncPushToken();
    } catch (e) {
      reportSilent(e, { where: 'bootstrap.bg.onlineSync' });
    }
  } catch (e) {
    reportSilent(e, { where: 'bootstrap.bg' });
  }
}

export function useAppBootstrap() {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const bootTimeout = setTimeout(() => {
      if (!alive) return;
      setError((prev) => prev ?? t('errors.bootTimeout'));
    }, 12000);

    (async () => {
      try {
        try {
          validateApiConfigOrThrow();
        } catch (e) {
          reportSilent(e, { where: 'bootstrap.validateApiConfig' });
        }
        await getDb();
        const s = await getSession();
        if (s.mahalleId) {
          try {
            await seedIfEmpty(s.mahalleId);
          } catch (e) {
            reportSilent(e, { where: 'bootstrap.seedIfEmpty' });
          }
        }
        if (!alive) return;
        clearTimeout(bootTimeout);
        setSession(s);
        setReady(true);
        // Ağ işleri UI’yi bloklamaz
        void runBackgroundSync(s);
      } catch (e) {
        if (!alive) return;
        clearTimeout(bootTimeout);
        setError(e instanceof Error ? e.message : t('errors.bootFailed'));
      }
    })();
    return () => {
      alive = false;
      clearTimeout(bootTimeout);
    };
  }, []);

  return { ready, session, setSession, error };
}
