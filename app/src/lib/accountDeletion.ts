/**
 * Faz 10 — yerel hesap / veri silme.
 * Oturum meta + SecureStore token + kullanıcının sqlite ilan/yanıt/taslak/outbox kayıtları.
 */
import { getDb, metaSet } from './db';
import { clearAuthToken } from './secureSecrets';
import { emitSession } from './sessionBus';
import { reportSilent } from './reportError';
import type { Session } from '../types';

const SESSION_KEY = 'session_v1';
const FAVORITES_KEY = 'favorite_listing_ids';
const BLOCKS_KEY = 'blocked_uids_v1';

function uid() {
  return `u_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

async function metaDelete(key: string): Promise<void> {
  const db = await getDb();
  await db.runAsync(`DELETE FROM meta WHERE key = ?`, [key]);
}

/**
 * Bu cihazdaki oturum ve kullanıcıya ait yerel veriyi siler; yeni boş oturum başlatır.
 * Sunucu tarafı kalıcı silme bu akışta yok (istemci-öncelikli KVKK talebi).
 */
export async function wipeLocalAccountData(): Promise<Session> {
  const db = await getDb();

  let previousUid: string | null = null;
  try {
    const raw = await db.getFirstAsync<{ value: string }>(
      'SELECT value FROM meta WHERE key = ?',
      [SESSION_KEY],
    );
    if (raw?.value) {
      const parsed = JSON.parse(raw.value) as { uid?: string };
      previousUid = parsed.uid ?? null;
    }
  } catch (e) {
    reportSilent(e, { where: 'accountDeletion.readSession' });
  }

  const run = async () => {
    if (previousUid) {
      const authored = await db.getAllAsync<{ id: string }>(
        `SELECT id FROM listings WHERE authorId = ?`,
        [previousUid],
      );
      for (const row of authored) {
        await db.runAsync(`DELETE FROM responses WHERE listingId = ?`, [row.id]);
        await db.runAsync(`DELETE FROM listings WHERE id = ?`, [row.id]);
      }
      await db.runAsync(`DELETE FROM responses WHERE fromUserId = ?`, [previousUid]);
    }

    await db.runAsync(`DELETE FROM drafts`);
    await db.runAsync(`DELETE FROM outbox`);
    await metaDelete(SESSION_KEY);
    await metaDelete(FAVORITES_KEY);
    await metaDelete(BLOCKS_KEY);
  };

  try {
    if (db.withTransactionAsync) await db.withTransactionAsync(run);
    else await run();
  } catch (e) {
    reportSilent(e, { where: 'accountDeletion.sqliteWipe' });
    // Kısmi başarısızlıkta yine token + oturumu temizlemeye devam et
  }

  await clearAuthToken();

  const fresh: Session = {
    uid: uid(),
    displayName: 'Komşu',
    mahalleId: null,
  };
  await metaSet(SESSION_KEY, JSON.stringify(fresh));
  emitSession(fresh);
  return fresh;
}
