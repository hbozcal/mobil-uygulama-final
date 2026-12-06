import * as Network from 'expo-network';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { AppText, FilterChip } from '../../src/components/ui';
import { NEIGHBORHOODS } from '../../src/data/neighborhoods';
import { getApiBaseUrl } from '../../src/services/apiConfig';
import { getSession } from '../../src/lib/session';
import {
  filterListings,
  flushPendingDrafts,
  listOpenByMahalle,
  seedIfEmpty,
} from '../../src/repository/listingsRepo';
import {
  countPendingOutbox,
  getActiveSyncLabel,
  startMahalleRealtime,
  syncMahalle,
} from '../../src/repository/syncRepo';
import { colors, radii, spacing, touch } from '../../src/theme';
import type { Listing, ListingType } from '../../src/types';

type FilterType = ListingType | 'all';

export default function MahalleScreen() {
  const [items, setItems] = useState<Listing[]>([]);
  const [mahalleId, setMahalleId] = useState<string | null>(null);
  const [mahalleName, setMahalleName] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const s = await getSession();
    if (!s.mahalleId) return;
    setMahalleId(s.mahalleId);

    const net = await Network.getNetworkStateAsync();
    const online = !!net.isConnected && net.isInternetReachable !== false;
    const pending = await countPendingOutbox();
    const notes: string[] = [];
    if (online) {
      const n = await flushPendingDrafts({
        uid: s.uid,
        displayName: s.displayName,
        mahalleId: s.mahalleId,
      });
      const sync = await syncMahalle(s.mahalleId);
      if (n > 0) notes.push(`${n} çevrimdışı taslak yayınlandı`);
      if (sync.flushed > 0) notes.push(`${sync.flushed} işlem senkronlandı`);
    } else if (pending > 0) {
      notes.push(`${pending} işlem gönderilmeyi bekliyor`);
    }
    notes.push(getActiveSyncLabel());
    const apiHost = (() => {
      try {
        return new URL(getApiBaseUrl()).host;
      } catch {
        return getApiBaseUrl();
      }
    })();
    notes.push(online ? `API: çevrimiçi (${apiHost})` : 'API: çevrimdışı');
    setSyncNote(notes.join(' · '));

    await seedIfEmpty(s.mahalleId);
    const list = await listOpenByMahalle(s.mahalleId);
    setItems(list);
    setMahalleName(NEIGHBORHOODS.find((n) => n.id === s.mahalleId)?.name ?? s.mahalleId);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  useEffect(() => {
    if (!mahalleId) return;
    return startMahalleRealtime(mahalleId, () => {
      load();
    });
  }, [mahalleId, load]);

  const visible = useMemo(
    () => filterListings(items, { type: filter, query }),
    [items, filter, query],
  );

  const counts = useMemo(
    () => ({
      all: items.length,
      need: items.filter((i) => i.type === 'need').length,
      offer: items.filter((i) => i.type === 'offer').length,
    }),
    [items],
  );

  return (
    <View style={styles.wrap}>
      <View style={styles.headerRow}>
        <View style={styles.chip} accessibilityRole="text">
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
          <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
            Değiştir
          </AppText>
        </Pressable>
      </View>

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

      <View style={styles.filters} accessibilityRole="tablist">
        {(
          [
            ['all', 'Tümü', counts.all],
            ['need', 'İhtiyaç', counts.need],
            ['offer', 'Teklif', counts.offer],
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

      {syncNote ? (
        <AppText variant="caption" style={styles.sync}>
          {syncNote}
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
        ListEmptyComponent={
          <AppText variant="caption" style={styles.empty}>
            {items.length === 0
              ? 'Bu mahallede henüz açık ilan yok. İlk ilanı sen ver.'
              : 'Arama / filtreye uyan ilan yok. Filtreyi temizle veya başka kelime dene.'}
          </AppText>
        }
        renderItem={({ item }) => (
          <ListingCard
            item={item}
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
    backgroundColor: colors.offerBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
  },
  changeHit: { minHeight: touch.min, justifyContent: 'center', paddingHorizontal: 4 },
  search: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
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
  empty: { textAlign: 'center', marginTop: 40, lineHeight: 22 },
});
