import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { NEIGHBORHOODS } from '../data/neighborhoods';
import { t } from '../i18n';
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
import { browseCellsForSession, filterListingsByCells } from '../lib/feedGeoFilter';
import { readDisasterModeFlag } from '../lib/disasterMode';
import { reportSilent } from '../lib/reportError';
import { getSession } from '../lib/session';
import { withTimeout } from '../lib/withTimeout';
import {
  verifiedSessionPatch,
  verifySessionMahalleWithGps,
} from '../lib/verifyMahalleSession';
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
import { useUiToastStore } from '../store/uiToastStore';
import type { Listing, Neighborhood } from '../types';
import { useInvalidateMahalleListings } from './useMahalleListings';
import { useMahalleFilters } from './useMahalleFilters';

/** Dismiss edilen mahalle id — aynı mahallede tekrar zorlamaz (isteğe bağlı özellik). */
const VERIFY_BANNER_DISMISS_KEY = 'komsukapisi.verifyBannerDismissedMahalle';

export function useMahalleScreen() {
  const filters = useMahalleFilters();
  const session = useSessionStore((s) => s.session);
  const patchSession = useSessionStore((s) => s.patch);
  const toast = useUiToastStore((s) => s.show);
  const invalidateListings = useInvalidateMahalleListings();
  const [verifyingLocation, setVerifyingLocation] = useState(false);
  const verifyGenRef = useRef(0);
  const verifyBusyRef = useRef(false);
  const mountedRef = useRef(true);
  const bannerDismissedRef = useRef<string | null>(null);
  const [gpsMismatch, setGpsMismatch] = useState<{
    neighborhood: Neighborhood;
    placeHint: string;
  } | null>(null);

  const [cacheItems, setCacheItems] = useState<Listing[]>([]);
  const [feedItems, setFeedItems] = useState<Listing[]>([]);
  const [feedTotal, setFeedTotal] = useState(0);
  const [mahalleId, setMahalleId] = useState<string | null>(null);
  const [mahalleName, setMahalleName] = useState('');
  const [browseRadiusM, setBrowseRadiusM] = useState<number>(GEO.BASE_RADIUS_M);
  const [browseCells, setBrowseCells] = useState<string[] | null>(null);
  const [mahalleH3, setMahalleH3] = useState<string | null>(null);
  const [disasterMode, setDisasterModeState] = useState(false);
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
  const loadGenRef = useRef(0);
  const browseCellsRef = useRef<string[] | null>(null);
  const mahalleH3Ref = useRef<string | null>(null);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const refreshFavorites = useCallback(async (isCurrent?: () => boolean) => {
    const ids = await getFavoriteIdSet();
    if (isCurrent && !isCurrent()) return;
    const favs = await listFavoriteListings(ids);
    if (isCurrent && !isCurrent()) return;
    setFavoriteIds(ids);
    setFavoriteListings(favs);
  }, []);

  const refreshLocalCache = useCallback(async (mid: string, isCurrent?: () => boolean) => {
    const list = await listOpenByMahalle(mid);
    if (isCurrent && !isCurrent()) return;
    const blocked = await getBlockedUidSet();
    if (isCurrent && !isCurrent()) return;
    blockedRef.current = blocked;
    setBlockedUids(blocked);
    setCacheItems(filterByBlockedAuthors(list, blocked));
    invalidateListings(mid);
  }, [invalidateListings]);

  const fetchFeedPage = useCallback(
    async (mid: string, offset: number, append: boolean): Promise<boolean> => {
      const req = ++feedRequestRef.current;
      if (offset === 0) setLoadingFeed(true);
      else setLoadingMore(true);
      try {
        const page = await searchMahalleListings(mid, {
          q: filters.debouncedQuery,
          type: filters.filter === 'favorites' ? 'all' : filters.filter,
          offset,
          cells: browseCellsRef.current ?? undefined,
        });
        if (req !== feedRequestRef.current || !mountedRef.current) return false;
        const slice = filterListingsByCells(
          filterByBlockedAuthors(page.items, blockedRef.current),
          browseCellsRef.current,
          mahalleH3Ref.current,
        );
        setFeedTotal(page.total);
        setFeedItems((prev) => (append ? [...prev, ...slice] : slice));
        return true;
      } catch (e) {
        if (req !== feedRequestRef.current || !mountedRef.current) return false;
        reportSilent(e, { where: 'useMahalleScreen.fetchFeedPage' });
        // Flaky ağda feed'i boşaltma / serverFeed flip etme — önceki liste + yerel cache kalsın
        return false;
      } finally {
        if (req === feedRequestRef.current && mountedRef.current) {
          setLoadingFeed(false);
          setLoadingMore(false);
        }
      }
    },
    [filters.debouncedQuery, filters.filter],
  );

  const load = useCallback(async () => {
    const gen = ++loadGenRef.current;
    const isCurrent = () => mountedRef.current && gen === loadGenRef.current;
    let s = useSessionStore.getState().session ?? session;
    if (!s) {
      try {
        s = await getSession();
      } catch (e) {
        reportSilent(e, { where: 'useMahalleScreen.load.session' });
        if (isCurrent()) setInitialLoading(false);
        return;
      }
    }
    if (!isCurrent()) return;
    if (!s.mahalleId) {
      setInitialLoading(false);
      return;
    }
    const mahalleIdAtStart = s.mahalleId;
    setMahalleId(mahalleIdAtStart);

    try {
      // Yerel liste önce: doğrulama ve ağ senkronu feed'i kilitlemesin.
      try {
        await seedIfEmpty(mahalleIdAtStart);
      } catch (e) {
        reportSilent(e, { where: 'useMahalleScreen.seedIfEmpty' });
      }
      if (!isCurrent()) return;
      await refreshLocalCache(mahalleIdAtStart, isCurrent);
      if (!isCurrent()) return;

      const live = useSessionStore.getState().session;
      const view = live?.mahalleId ? live : s;
      const mid = view.mahalleId ?? mahalleIdAtStart;
      const n = NEIGHBORHOODS.find((x) => x.id === mid);
      setMahalleId(mid);
      setMahalleName(n?.name ?? mid);
      const radius = view.browseRadiusMeters ?? GEO.BASE_RADIUS_M;
      setBrowseRadiusM(radius);
      const h3 = view.h3Index ?? n?.h3Index ?? null;
      mahalleH3Ref.current = h3;
      setMahalleH3(h3);
      const cells = browseCellsForSession({
        h3Index: h3,
        browseRadiusMeters: radius,
      });
      browseCellsRef.current = cells;
      setBrowseCells(cells);

      const disaster =
        view.disasterMode === true || (await readDisasterModeFlag());
      if (!isCurrent()) return;
      setDisasterModeState(disaster);
      await refreshFavorites(isCurrent);
      if (!isCurrent()) return;
      setInitialLoading(false);

      let showVerify = s.mahalleVerified !== true;
      if (showVerify) {
        try {
          const dismissedFor = await AsyncStorage.getItem(VERIFY_BANNER_DISMISS_KEY);
          if (!isCurrent()) return;
          if (dismissedFor && dismissedFor === mahalleIdAtStart) showVerify = false;
        } catch (e) {
          reportSilent(e, { where: 'useMahalleScreen.verifyBanner' });
        }
      }
      if (!isCurrent()) return;
      const latest = useSessionStore.getState().session;
      if (latest?.mahalleId === mahalleIdAtStart && latest.mahalleVerified === true) {
        showVerify = false;
      }
      if (bannerDismissedRef.current === mahalleIdAtStart) showVerify = false;
      setUnverifiedBanner(showVerify);

      let online = false;
      try {
        online = await withTimeout(isOnline(), 4_000, 'online-timeout');
      } catch (e) {
        reportSilent(e, { where: 'useMahalleScreen.isOnline' });
        online = false;
      }
      if (!isCurrent()) return;
      const useServer = online && isApiConfigured();
      const pending = await countPendingOutbox();
      if (!isCurrent()) return;
      const notes: string[] = [];

      if (online) {
        try {
          await syncBlocksFromServer();
        } catch (e) {
          reportSilent(e, { where: 'useMahalleScreen.syncBlocks' });
        }
        if (!isCurrent()) return;
        try {
          const published = await flushPendingDrafts({
            uid: s.uid,
            displayName: s.displayName,
            mahalleId: mahalleIdAtStart,
          });
          if (!isCurrent()) return;
          if (published > 0) notes.push(t('mahalleHome.syncPublished', { count: published }));
        } catch (e) {
          reportSilent(e, { where: 'useMahalleScreen.flushDrafts' });
        }
        if (!isCurrent()) return;
        try {
          const sync = await syncMahalle(mahalleIdAtStart);
          if (!isCurrent()) return;
          if (sync.flushed > 0) {
            notes.push(t('mahalleHome.syncFlushed', { count: sync.flushed }));
          }
        } catch (e) {
          reportSilent(e, { where: 'useMahalleScreen.syncMahalle' });
        }
        if (!isCurrent()) return;
        await refreshLocalCache(mahalleIdAtStart, isCurrent);
        if (!isCurrent()) return;
        if (useServer) {
          const ok = await fetchFeedPage(mid, 0, false);
          if (isCurrent() && ok) setServerFeed(true);
        }
      } else if (pending > 0) {
        notes.push(t('mahalleHome.syncPending', { count: pending }));
        if (isCurrent()) setServerFeed(false);
      } else {
        notes.push(t('mahalleHome.syncOffline'));
        if (isCurrent()) setServerFeed(false);
      }
      if (!isCurrent()) return;
      setStatusNote(notes.length ? notes.join(' · ') : null);
    } catch (e) {
      reportSilent(e, { where: 'useMahalleScreen.load' });
    } finally {
      if (isCurrent()) setInitialLoading(false);
    }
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
    if (serverFeed && !(loadingFeed && feedItems.length === 0 && cacheItems.length > 0)) {
      return feedItems;
    }
    const local = filterListings(cacheItems, {
      type: filters.filter,
      query: filters.debouncedQuery,
    });
    return filterListingsByCells(local, browseCells, mahalleH3);
  }, [
    serverFeed,
    feedItems,
    loadingFeed,
    cacheItems,
    filters.filter,
    filters.debouncedQuery,
    favoriteListings,
    blockedUids,
    browseCells,
    mahalleH3,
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
    if (!mountedRef.current) return;
    setRefreshing(true);
    try {
      await load();
    } finally {
      if (mountedRef.current) setRefreshing(false);
    }
  }, [load]);

  const dismissVerifyBanner = useCallback(async () => {
    const known = (useSessionStore.getState().session ?? session)?.mahalleId ?? null;
    if (known) bannerDismissedRef.current = known;
    if (mountedRef.current) setUnverifiedBanner(false);
    try {
      const mid = known ?? (await getSession()).mahalleId;
      if (mid) {
        bannerDismissedRef.current = mid;
        await AsyncStorage.setItem(VERIFY_BANNER_DISMISS_KEY, mid);
      }
    } catch (e) {
      reportSilent(e, { where: 'useMahalleScreen.dismissVerifyBanner' });
    }
  }, [session]);

  const verifyWithLocation = useCallback(async () => {
    if (verifyBusyRef.current) return;
    verifyBusyRef.current = true;
    const gen = ++verifyGenRef.current;
    setVerifyingLocation(true);
    try {
      const s = useSessionStore.getState().session ?? session ?? (await getSession());
      if (gen !== verifyGenRef.current) return;
      if (!s.mahalleId) return;
      const result = await verifySessionMahalleWithGps(s, mahalleName);
      if (gen !== verifyGenRef.current || !mountedRef.current) return;
      if (result.ok) {
        await patchSession({ mahalleVerified: true });
        if (gen !== verifyGenRef.current || !mountedRef.current) return;
        loadGenRef.current += 1;
        bannerDismissedRef.current = null;
        setUnverifiedBanner(false);
        setGpsMismatch(null);
        void load();
        try {
          await AsyncStorage.removeItem(VERIFY_BANNER_DISMISS_KEY);
        } catch {
          /* ignore */
        }
        toast(t('mahalleHome.verifyOk'));
        return;
      }
      if (result.reason === 'mismatch' && result.neighborhood) {
        setGpsMismatch({
          neighborhood: result.neighborhood,
          placeHint: result.placeHint || result.neighborhood.name,
        });
        return;
      }
      toast(result.message || t('mahalleSec.locUnknown'));
    } catch (e) {
      if (gen !== verifyGenRef.current || !mountedRef.current) return;
      reportSilent(e, { where: 'useMahalleScreen.verifyWithLocation' });
      toast(t('mahalleSec.locTimeout'));
    } finally {
      if (gen === verifyGenRef.current) {
        verifyBusyRef.current = false;
        if (mountedRef.current) setVerifyingLocation(false);
      }
    }
  }, [session, patchSession, toast, mahalleName, load]);

  const dismissGpsMismatch = useCallback(() => {
    if (verifyBusyRef.current) return;
    setGpsMismatch(null);
  }, []);

  const acceptGpsMismatch = useCallback(async () => {
    if (!gpsMismatch || verifyBusyRef.current) return;
    verifyBusyRef.current = true;
    const gen = ++verifyGenRef.current;
    setVerifyingLocation(true);
    try {
      const n = gpsMismatch.neighborhood;
      await patchSession(verifiedSessionPatch(n));
      if (gen !== verifyGenRef.current || !mountedRef.current) return;
      loadGenRef.current += 1;
      bannerDismissedRef.current = null;
      setMahalleId(n.id);
      setMahalleName(n.name);
      setUnverifiedBanner(false);
      setGpsMismatch(null);
      try {
        await AsyncStorage.removeItem(VERIFY_BANNER_DISMISS_KEY);
      } catch {
        /* ignore */
      }
      toast(t('mahalleHome.verifyOk'));
      await load();
    } catch (e) {
      if (gen !== verifyGenRef.current || !mountedRef.current) return;
      reportSilent(e, { where: 'useMahalleScreen.acceptGpsMismatch' });
      toast(t('mahalleSec.locTimeout'));
    } finally {
      if (gen === verifyGenRef.current) {
        verifyBusyRef.current = false;
        if (mountedRef.current) setVerifyingLocation(false);
      }
    }
  }, [gpsMismatch, patchSession, toast, load]);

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
    disasterMode,
    statusNote,
    unverifiedBanner,
    dismissVerifyBanner,
    verifyWithLocation,
    verifyingLocation,
    gpsMismatch,
    dismissGpsMismatch,
    acceptGpsMismatch,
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
