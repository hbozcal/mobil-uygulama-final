import { Ionicons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { ListingCardSkeleton } from '../../src/components/ListingCardSkeleton';
import { AppText, FilterChip } from '../../src/components/ui';
import { NEIGHBORHOODS } from '../../src/data/neighborhoods';
import {
  filterByBlockedAuthors,
  getBlockedUidSet,
  syncBlocksFromServer,
} from '../../src/lib/blocks';
import { getSession } from '../../src/lib/session';
import {
  filterListings,
  flushPendingDrafts,
  listOpenByMahalle,
  searchMahalleListings,
  seedIfEmpty,
} from '../../src/repository/listingsRepo';
import {
  countPendingOutbox,
  isOnline,
  startMahalleRealtime,
  syncMahalle,
} from '../../src/repository/syncRepo';
import {
  getFavoriteIdSet,
  listFavoriteListings,
  toggleFavoriteListing,
} from '../../src/lib/favorites';
import { isApiConfigured } from '../../src/services/apiConfig';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { Listing, ListingType } from '../../src/types';

type FilterType = ListingType | 'all' | 'favorites';

const SEARCH_DEBOUNCE_MS = 300;

export default function MahalleScreen() {
  const [cacheItems, setCacheItems] = useState<Listing[]>([]);
  const [feedItems, setFeedItems] = useState<Listing[]>([]);
  const [feedTotal, setFeedTotal] = useState(0);
  const [mahalleId, setMahalleId] = useState<string | null>(null);
  const [mahalleName, setMahalleName] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [loadingFeed, setLoadingFeed] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [serverFeed, setServerFeed] = useState(false);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [query, setQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [unverifiedBanner, setUnverifiedBanner] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [favoriteIds, setFavoriteIds] = useState<Set<string>>(new Set());
  const [favoriteListings, setFavoriteListings] = useState<Listing[]>([]);
  const blockedRef = useRef<Set<string>>(new Set());
  const feedRequestRef = useRef(0);

  const refreshFavorites = useCallback(async () => {
    const ids = await getFavoriteIdSet();
    setFavoriteIds(ids);
    setFavoriteListings(await listFavoriteListings(ids));
  }, []);

  useEffect(() => {
    const t = setTimeout(() => setDebouncedQuery(query), SEARCH_DEBOUNCE_MS);
    return () => clearTimeout(t);
  }, [query]);

  const refreshLocalCache = useCallback(async (mid: string) => {
    const list = await listOpenByMahalle(mid);
    const blocked = await getBlockedUidSet();
    blockedRef.current = blocked;
    setCacheItems(filterByBlockedAuthors(list, blocked));
    return blocked;
  }, []);

  const fetchFeedPage = useCallback(
    async (mid: string, offset: number, append: boolean) => {
      const req = ++feedRequestRef.current;
      if (offset === 0) setLoadingFeed(true);
      else setLoadingMore(true);
      try {
        const page = await searchMahalleListings(mid, {
          q: debouncedQuery,
          type: filter === 'favorites' ? 'all' : filter,
          offset,
        });
        if (req !== feedRequestRef.current) return;
        const blocked = blockedRef.current;
        const slice = filterByBlockedAuthors(page.items, blocked);
        setFeedTotal(page.total);
        setFeedItems((prev) => (append ? [...prev, ...slice] : slice));
      } catch {
        if (req !== feedRequestRef.current) return;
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
    [debouncedQuery, filter],
  );

  const load = useCallback(async () => {
    const s = await getSession();
    if (!s.mahalleId) return;
    setMahalleId(s.mahalleId);

    const online = await isOnline();
    const useServer = online && isApiConfigured();
    setServerFeed(useServer);
    const pending = await countPendingOutbox();
    const notes: string[] = [];
    setUnverifiedBanner(!!s.mahalleId && s.mahalleVerified !== true);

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

    if (useServer) {
      await fetchFeedPage(s.mahalleId, 0, false);
    }

    setMahalleName(NEIGHBORHOODS.find((n) => n.id === s.mahalleId)?.name ?? s.mahalleId);
    await refreshFavorites();
    setInitialLoading(false);
  }, [fetchFeedPage, refreshFavorites, refreshLocalCache]);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (!mahalleId || !serverFeed || filter === 'favorites') return;
    fetchFeedPage(mahalleId, 0, false);
  }, [mahalleId, serverFeed, debouncedQuery, filter, fetchFeedPage]);

  useEffect(() => {
    if (!mahalleId) return;
    return startMahalleRealtime(mahalleId, () => {
      load();
    });
  }, [mahalleId, load]);

  const visible = useMemo(() => {
    if (filter === 'favorites') {
      return filterListings(filterByBlockedAuthors(favoriteListings, blockedRef.current), {
        type: 'all',
        query: debouncedQuery,
      });
    }
    if (serverFeed) return feedItems;
    return filterListings(cacheItems, { type: filter, query: debouncedQuery });
  }, [serverFeed, feedItems, cacheItems, filter, debouncedQuery, favoriteListings]);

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
  }, [
    mahalleId,
    canLoadMore,
    loadingMore,
    loadingFeed,
    fetchFeedPage,
    feedItems.length,
  ]);

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <View style={styles.chip} accessibilityRole="text">
          <Ionicons name="location" size={14} color={colors.offer} style={{ marginRight: 4 }} />
          <AppText variant="caption" style={{ color: colors.offer, fontFamily: 'Inter_600SemiBold' }}>
            {mahalleName || 'Mahalle'} · ~1 km
          </AppText>
        </View>
        <Pressable
          onPress={() => router.push('/mahalle-sec')}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Mahalle değiştir"
          style={styles.changeHit}
        >
          <AppText variant="bodyStrong" style={{ fontSize: 13, color: colors.ink }}>
            Değiştir
          </AppText>
        </Pressable>
      </View>

      <View style={styles.searchWrap}>
        <Ionicons name="search" size={18} color={colors.mutedSoft} style={styles.searchIcon} />
        <TextInput
          style={styles.search}
          value={query}
          onChangeText={setQuery}
          placeholder="Başlık, açıklama veya komşu ara"
          placeholderTextColor={colors.mutedSoft}
          clearButtonMode="while-editing"
          accessibilityLabel="İlan ara"
          returnKeyType="search"
        />
      </View>

      <View style={styles.filters} accessibilityRole="tablist">
        {(
          [
            ['all', 'Tümü', counts.all],
            ['need', 'İhtiyaç', counts.need],
            ['offer', 'Teklif', counts.offer],
            ['favorites', 'Favoriler', favoriteIds.size],
          ] as const
        ).map(([key, label, count]) => (
          <FilterChip
            key={key}
            label={`${label} (${count})`}
            selected={filter === key}
            onPress={() => setFilter(key)}
          />
        ))}
      </View>

      {unverifiedBanner ? (
        <Pressable
          onPress={() => router.push('/mahalle-sec')}
          style={styles.verifyBanner}
          accessibilityRole="button"
          accessibilityLabel="Mahalle doğrulama"
        >
          <Ionicons name="shield-outline" size={16} color={colors.need} />
          <AppText variant="caption" style={{ flex: 1, color: colors.need, lineHeight: 18 }}>
            Mahallen doğrulanmadı. Davet kodunu girmek için dokun.
          </AppText>
        </Pressable>
      ) : null}

      {statusNote ? (
        <AppText variant="caption" style={styles.sync}>
          {statusNote}
        </AppText>
      ) : null}

      <FlatList
        data={visible}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            colors={[colors.ink]}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        onEndReached={() => {
          loadMore();
        }}
        onEndReachedThreshold={0.35}
        ListFooterComponent={
          canLoadMore ? (
            <Pressable
              onPress={() => loadMore()}
              style={styles.loadMore}
              accessibilityRole="button"
              accessibilityLabel="Daha fazla ilan yükle"
              disabled={loadingMore}
            >
              {loadingMore ? (
                <ActivityIndicator color={colors.ink} />
              ) : (
                <AppText variant="bodyStrong" style={{ color: colors.ink }}>
                  Daha fazla
                </AppText>
              )}
            </Pressable>
          ) : undefined
        }
        ListEmptyComponent={
          initialLoading || (loadingFeed && serverFeed && filter !== 'favorites') ? (
            <View style={styles.skeletonList}>
              <ListingCardSkeleton />
              <ListingCardSkeleton withImage />
              <ListingCardSkeleton />
            </View>
          ) : (
            <View style={styles.emptyBox}>
              <Ionicons
                name={filter === 'favorites' ? 'heart-outline' : 'leaf-outline'}
                size={36}
                color={colors.mutedSoft}
              />
              <AppText variant="caption" style={styles.empty}>
                {filter === 'favorites'
                  ? favoriteIds.size === 0
                    ? 'Henüz favori ilanın yok. Karttaki kalbe dokunarak ekle.'
                    : 'Aramana uyan favori ilan yok.'
                  : cacheItems.length === 0
                    ? 'Bu mahallede henüz açık ilan yok. İlk ilanı sen ver.'
                    : 'Arama veya filtreye uyan ilan yok. Filtreyi temizle veya başka kelime dene.'}
              </AppText>
            </View>
          )
        }
        renderItem={({ item }) => (
          <ListingCard
            item={item}
            favorite={favoriteIds.has(item.id)}
            onToggleFavorite={async () => {
              await toggleFavoriteListing(item.id);
              await refreshFavorites();
            }}
            onPress={() => router.push(`/ilan/${item.id}` as Href)}
          />
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  headerRow: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.offerBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
  },
  changeHit: { minHeight: touch.min, justifyContent: 'center', paddingHorizontal: 4 },
  searchWrap: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    minHeight: touch.min,
    paddingHorizontal: 12,
  },
  searchIcon: { marginRight: 8 },
  search: {
    flex: 1,
    minHeight: touch.min - 2,
    paddingVertical: 10,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  sync: {
    marginHorizontal: spacing.md,
    marginTop: 8,
    color: colors.offer,
    fontFamily: 'Inter_600SemiBold',
  },
  verifyBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  skeletonList: { gap: 0 },
  loadMore: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    alignItems: 'center',
    minHeight: touch.min,
    justifyContent: 'center',
  },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 12, paddingHorizontal: 24 },
  empty: { textAlign: 'center', lineHeight: 22 },
});