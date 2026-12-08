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
import { getSession } from '../../src/lib/session';
import { formatSyncStatsDebug } from '../../src/lib/syncStats';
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
import { getApiBaseUrl } from '../../src/services/api';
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
    if (__DEV__) notes.push(formatSyncStatsDebug());
    try {
      notes.push(online ? `API: çevrimiçi (${new URL(getApiBaseUrl()).host})` : 'API: çevrimdışı');
    } catch {
      notes.push(online ? 'API: çevrimiçi' : 'API: çevrimdışı');
    }
    setSyncNote(notes.join(' · '));

    await seedIfEmpty(s.mahalleId);
    setItems(await listOpenByMahalle(s.mahalleId));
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
      <View style={styles.header}>
        <AppText variant="caption">{mahalleName}</AppText>
        <Pressable
          onPress={() => router.push('/mahalle-sec')}
          accessibilityRole="button"
          style={styles.changeBtn}
        >
          <AppText variant="label" style={{ color: colors.offer }}>
            Değiştir
          </AppText>
        </Pressable>
      </View>

      {syncNote ? (
        <AppText variant="caption" style={styles.syncNote} numberOfLines={2}>
          {syncNote}
        </AppText>
      ) : null}

      <TextInput
        value={query}
        onChangeText={setQuery}
        placeholder="Ara…"
        placeholderTextColor={colors.mutedSoft}
        style={styles.search}
      />

      <View style={styles.filters}>
        <FilterChip label={`Tümü (${counts.all})`} active={filter === 'all'} onPress={() => setFilter('all')} />
        <FilterChip label={`İhtiyaç (${counts.need})`} active={filter === 'need'} onPress={() => setFilter('need')} />
        <FilterChip label={`Teklif (${counts.offer})`} active={filter === 'offer'} onPress={() => setFilter('offer')} />
      </View>

      <FlatList
        data={visible}
        keyExtractor={(item) => item.id}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
            tintColor={colors.ink}
          />
        }
        ListEmptyComponent={
          <AppText variant="caption" style={{ marginTop: spacing.lg, textAlign: 'center' }}>
            Bu mahallede henüz açık ilan yok.
          </AppText>
        }
        renderItem={({ item }) => (
          <ListingCard
            item={item}
            onPress={() => router.push(`/ilan/${item.id}` as Href)}
          />
        )}
        contentContainerStyle={{ paddingBottom: spacing.lg }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, paddingHorizontal: spacing.lg, backgroundColor: colors.canvas },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: spacing.sm,
    minHeight: touch.min / 2,
  },
  changeBtn: { minHeight: touch.min / 2, justifyContent: 'center' },
  syncNote: { marginTop: 4, marginBottom: spacing.sm, lineHeight: 18 },
  search: {
    minHeight: touch.min,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.white,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    color: colors.ink,
    marginBottom: spacing.sm,
  },
  filters: { flexDirection: 'row', marginBottom: spacing.md },
});
