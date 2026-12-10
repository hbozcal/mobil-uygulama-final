import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import {
  filterByBlockedAuthors,
  getBlockedUidSet,
  syncBlocksFromServer,
} from '../lib/blocks';
import {
  getFavoriteIdSet,
  listFavoriteListings,
  toggleFavoriteListing,
} from '../lib/favorites';
import { GEO } from '../lib/geoPolicy';
import { reportSilent } from '../lib/reportError';
import { getSession } from '../lib/session';
import { isApiConfigured } from '../services/apiConfig';
import {
  filterListings,
  flushPendingDrafts,
  listOpenByMahalle,
  searchMahalleListings,
  seedIfEmpty,
} from '../repository/listingsRepo';
import {
  countPendingOutbox,
  isOnline,
  startMahalleRealtime,
  syncMahalle,
} from '../repository/syncRepo';
import { useSessionStore } from '../store/sessionStore';
import type { Listing } from '../types';
import { useInvalidateMahalleListings } from './useMahalleListings';
import { useMahalleFilters } from './useMahalleFilters';

const VERIFY_BANNER_DISMISS_KEY = 'komsukapisi.verifyBannerDismissedAt';
const VERIFY_BANNER_TTL_MS = 24 * 60 * 60 * 1000;

export function useMahalleScreen() {
  const filters = useMahalleFilters();
  const session = useSessionStore((s) => s.session);
  const invalidateListings = useInvalidateMahalleListings();

  const [cacheItems, setCacheItems] = useState<Listing[]>([]);
  const [feedItems, setFeedItems] = useState<Listing[]>([]);
  const [feedTotal, setFeedTotal] = useState(0);
  const [mahalleId, setMahalleId] = useState<string | null>(null);
  const [mahalleName, setMahalleName] = useState('');
  const [browseRadiusM, setBrowseRadiusM] = useState<number>(GEO.BASE_RADIUS_M);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [serverFeed, setServerFeed] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [unverifiedBanner, setUnverifiedBanner] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteListings, setFavoriteListings] = useState<Listing[]>([]);
  const [blockedUids, setBlockedUids] = useState<Set<string>>(() => new Set());
  const blockedRef = useRef<Set<string>>(new Set());
  const feedRequestRef = useRef(0);

  const refreshFavorites = useCallback(async () => {
    const ids = await getFavoriteIdSet();
    setFavoriteIds(ids);
    setFavoriteListings(await listFavoriteListings(ids));
  }, []);

  const refreshLocalCache = useCallback(async (mid: string) => {
    const list = await listOpenByMahalle(mid);
    const blocked = await getBlockedUidSet();
    blockedRef.current = blocked;
    setBlockedUids(blocked);
    setCacheItems(filterByBlockedAuthors(list, blocked));
    invalidateListings(mid);
  }, [invalidateListings]);

  const fetchFeedPage = useCallback(
    async (mid: string, offset: number, append: boolean) => {
      const req = ++feedRequestRef.current;
      if (offset === 0) setLoadingFeed(true);
      else setLoadingMore(true);
      try {
        const page = await searchMahalleListings(mid, {
          q: filters.debouncedQuery,
          type: filters.filter === 'favorites' ? 'all' : filters.filter,
          offset,
        });
        if (req !== feedRequestRef.current) return;
        const slice = filterByBlockedAuthors(page.items, blockedRef.current);
        setFeedTotal(page.total);
        setFeedItems((prev) => (append ? [...prev, ...slice] : slice));
      } catch (e) {
        if (req !== feedRequestRef.current) return;
        reportSilent(e, { where: 'useMahalleScreen.fetchFeedPage' });
        setServerFeed(false);
        setFeedItems([]);
        setFeedTotal(0);
      } finally {
        if (req === feedRequestRef.current) {
          setLoadingFeed(false);
          setLoadingMore(false);
        }
      }
    },
    [filters.debouncedQuery, filters.filter],
  );

  const load = useCallback(async () => {
    const s = session ?? (await getSession());
    if (!s.mahalleId) return;
    setMahalleId(s.mahalleId);

    const online = await isOnline();
    const useServer = online && isApiConfigured();
    setServerFeed(useServer);
    const pending = await countPendingOutbox();
    const notes: string[] = [];
    let showVerify = s.mahalleVerified !== true;
    if (showVerify) {
      try {
        const raw = await AsyncStorage.getItem(VERIFY_BANNER_DISMISS_KEY);
        const at = raw ? Number(raw) : 0;
        if (at && Date.now() - at < VERIFY_BANNER_TTL_MS) showVerify = false;
      } catch (e) {
        reportSilent(e, { where: 'useMahalleScreen.verifyBanner' });
      }
    }
    setUnverifiedBanner(showVerify);

    if (online) {
      await syncBlocksFromServer();
      const n = await flushPendingDrafts({
        uid: s.uid,
        displayName: s.displayName,
        mahalleId: s.mahalleId,
      });
      const sync = await syncMahalle(s.mahalleId);
      if (n > 0) notes.push(`${n} bekleyen ilan yayınlandı`);
      if (sync.flushed > 0) notes.push(`${sync.flushed} işlem güncellendi`);
    } else if (pending > 0) {
      notes.push(`${pending} işlem bağlantı bekliyor`);
    } else if (!online) {
      notes.push('Çevrimdışı — mahalle önbelleği gösteriliyor');
    }
    setStatusNote(notes.length ? notes.join(' · ') : null);

    await seedIfEmpty(s.mahalleId);
    await refreshLocalCache(s.mahalleId);
    if (useServer) await fetchFeedPage(s.mahalleId, 0, false);

    const n = NEIGHBORHOODS.find((x) => x.id === s.mahalleId);
    setMahalleName(n?.name ?? s.mahalleId);
    setBrowseRadiusM(s.browseRadiusMeters ?? GEO.BASE_RADIUS_M);
    await refreshFavorites();
    setInitialLoading(false);
  }, [session, fetchFeedPage, refreshFavorites, refreshLocalCache]);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    if (!mahalleId || !serverFeed || filters.filter === 'favorites') return;
    void fetchFeedPage(mahalleId, 0, false);
  }, [mahalleId, serverFeed, filters.debouncedQuery, filters.filter, fetchFeedPage]);

  useEffect(() => {
    if (!mahalleId) return;
    return startMahalleRealtime(mahalleId, () => {
      void load();
      invalidateListings(mahalleId);
    });
  }, [mahalleId, load, invalidateListings]);

  const visible = useMemo(() => {
    if (filters.filter === 'favorites') {
      return filterListings(filterByBlockedAuthors(favoriteListings, blockedUids), {
        type: 'all',
        query: filters.debouncedQuery,
      });
    }
    if (serverFeed) return feedItems;
    return filterListings(cacheItems, {
      type: filters.filter,
      query: filters.debouncedQuery,
    });
  }, [
    serverFeed,
    feedItems,
    cacheItems,
    filters.filter,
    filters.debouncedQuery,
    favoriteListings,
    blockedUids,
  ]);

  const counts = useMemo(
    () => ({
      all: cacheItems.length,
      need: cacheItems.filter((i) => i.type === 'need').length,
      offer: cacheItems.filter((i) => i.type === 'offer').length,
    }),
    [cacheItems],
  );

  const canLoadMore = serverFeed && feedItems.length < feedTotal;

  const loadMore = useCallback(async () => {
    if (!mahalleId || !canLoadMore || loadingMore || loadingFeed) return;
    await fetchFeedPage(mahalleId, feedItems.length, true);
  }, [mahalleId, canLoadMore, loadingMore, loadingFeed, fetchFeedPage, feedItems.length]);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }, [load]);

  const dismissVerifyBanner = useCallback(async () => {
    await AsyncStorage.setItem(VERIFY_BANNER_DISMISS_KEY, String(Date.now()));
    setUnverifiedBanner(false);
  }, []);

  const onToggleFavorite = useCallback(
    async (id: string) => {
      await toggleFavoriteListing(id);
      await refreshFavorites();
    },
    [refreshFavorites],
  );

  return {
    filters,
    mahalleName,
    browseRadiusM,
    statusNote,
    unverifiedBanner,
    dismissVerifyBanner,
    visible,
    counts,
    favoriteIds,
    cacheEmpty: cacheItems.length === 0,
    initialLoading,
    loadingFeed,
    serverFeed,
    refreshing,
    canLoadMore,
    loadingMore,
    onRefresh,
    loadMore,
    onToggleFavorite,
  };
}
