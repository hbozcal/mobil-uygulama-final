import type { Listing } from '../types';
import {
  listListingsByMahalle,
  listResponsesByMahalle,
} from '../repository/listingsStore';
import { loadLastSeenMap } from './lastSeenResponses';
import {
  buildInboxThreads,
  unreadMapForOwned,
  type InboxThread,
} from './inboxThreadsModel';

export type { InboxThread };
export { buildInboxThreads } from './inboxThreadsModel';

/**
 * Gelen kutusu: kullanıcı sahip veya kabul edilmiş yardımcı olduğu ilanlar.
 * Son mesaj + göreli zaman için lastAt; derin bağ /ilan/[id].
 */
export async function listInboxThreads(
  uid: string,
  mahalleId: string,
): Promise<InboxThread[]> {
  if (!uid || !mahalleId) return [];

  const [listings, responses, lastSeen] = await Promise.all([
    listListingsByMahalle(mahalleId),
    listResponsesByMahalle(mahalleId),
    loadLastSeenMap(),
  ]);

  const visible = listings.filter((l) => String(l.status) !== 'withdrawn');
  return buildInboxThreads(uid, visible, responses, lastSeen);
}

/** Sahibin açık/yanıtlanmış ilanları için okunmamış yanıt sayıları. */
export async function unreadCountsForOwnedListings(
  uid: string,
  mahalleId: string,
  owned: Listing[],
): Promise<Record<string, number>> {
  if (!uid || !mahalleId || owned.length === 0) return {};
  const [responses, lastSeen] = await Promise.all([
    listResponsesByMahalle(mahalleId),
    loadLastSeenMap(),
  ]);
  return unreadMapForOwned(uid, owned, responses, lastSeen);
}

/** Gelen kutusu sekmesi için toplam okunmamış yanıt sayısı. */
export async function totalInboxUnread(uid: string, mahalleId: string): Promise<number> {
  const threads = await listInboxThreads(uid, mahalleId);
  return threads.reduce((sum, th) => sum + th.unread, 0);
}
