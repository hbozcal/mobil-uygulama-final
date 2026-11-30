import * as Network from 'expo-network';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useMemo, useState } from 'react';
import {
  FlatList,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { NEIGHBORHOODS } from '../../src/data/neighborhoods';
import { getSession } from '../../src/lib/session';
import {
  filterListings,
  flushPendingDrafts,
  listOpenByMahalle,
  seedIfEmpty,
} from '../../src/repository/listingsRepo';
import { colors, spacing } from '../../src/theme';
import type { Listing, ListingType } from '../../src/types';

type FilterType = ListingType | 'all';

export default function MahalleScreen() {
  const [items, setItems] = useState<Listing[]>([]);
  const [mahalleName, setMahalleName] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterType>('all');
  const [query, setQuery] = useState('');

  const load = useCallback(async () => {
    const s = await getSession();
    if (!s.mahalleId) return;

    const net = await Network.getNetworkStateAsync();
    const online = !!net.isConnected && net.isInternetReachable !== false;
    if (online) {
      const n = await flushPendingDrafts({
        uid: s.uid,
        displayName: s.displayName,
        mahalleId: s.mahalleId,
      });
      setSyncNote(n > 0 ? `${n} çevrimdışı taslak yayınlandı.` : null);
    }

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
        <View style={styles.chip}>
          <Text style={styles.chipText}>{mahalleName || 'Mahalle'} · ~1 km</Text>
        </View>
        <Pressable onPress={() => router.push('/mahalle-sec')} hitSlop={8}>
          <Text style={styles.change}>Değiştir</Text>
        </Pressable>
      </View>

      <TextInput
        style={styles.search}
        value={query}
        onChangeText={setQuery}
        placeholder="Başlık, açıklama veya komşu ara"
        placeholderTextColor={colors.muted}
        clearButtonMode="while-editing"
      />

      <View style={styles.filters}>
        {(
          [
            ['all', 'Tümü', counts.all],
            ['need', 'İhtiyaç', counts.need],
            ['offer', 'Teklif', counts.offer],
          ] as const
        ).map(([key, label, count]) => {
          const active = filter === key;
          return (
            <Pressable
              key={key}
              onPress={() => setFilter(key)}
              style={[styles.filterBtn, active && styles.filterActive]}
            >
              <Text style={[styles.filterText, active && styles.filterTextActive]}>
                {label} ({count})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {syncNote ? <Text style={styles.sync}>{syncNote}</Text> : null}

      <FlatList
        data={visible}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListEmptyComponent={
          <Text style={styles.empty}>
            {items.length === 0
              ? 'Bu mahallede henüz açık ilan yok. İlk ilanı sen ver.'
              : 'Arama / filtreye uyan ilan yok. Filtreyi temizle veya başka kelime dene.'}
          </Text>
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
  wrap: { flex: 1, backgroundColor: colors.soft },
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
    borderRadius: 8,
  },
  chipText: { color: colors.offer, fontWeight: '600', fontSize: 13 },
  change: { color: colors.ink, fontWeight: '700', fontSize: 13 },
  search: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    color: colors.ink,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
  },
  filterBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    borderRadius: 10,
    paddingVertical: 10,
    alignItems: 'center',
  },
  filterActive: { backgroundColor: colors.ink, borderColor: colors.ink },
  filterText: { fontSize: 12, fontWeight: '600', color: colors.ink },
  filterTextActive: { color: colors.white },
  sync: {
    marginHorizontal: spacing.md,
    marginTop: 8,
    color: colors.offer,
    fontWeight: '600',
    fontSize: 13,
  },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40, lineHeight: 22 },
});
