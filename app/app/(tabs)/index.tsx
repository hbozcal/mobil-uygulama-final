import * as Network from 'expo-network';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { NEIGHBORHOODS } from '../../src/data/neighborhoods';
import { getSession } from '../../src/lib/session';
import {
  flushPendingDrafts,
  listOpenByMahalle,
  seedIfEmpty,
} from '../../src/repository/listingsRepo';
import { colors, spacing } from '../../src/theme';
import type { Listing } from '../../src/types';

export default function MahalleScreen() {
  const [items, setItems] = useState<Listing[]>([]);
  const [mahalleName, setMahalleName] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [syncNote, setSyncNote] = useState<string | null>(null);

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

  return (
    <View style={styles.wrap}>
      <View style={styles.chip}>
        <Text style={styles.chipText}>{mahalleName || 'Mahalle'} · ~1 km</Text>
      </View>
      {syncNote ? <Text style={styles.sync}>{syncNote}</Text> : null}
      <FlatList
        data={items}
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
          <Text style={styles.empty}>Bu mahallede henüz açık ilan yok. İlk ilanı sen ver.</Text>
        }
        renderItem={({ item }) => <ListingCard item={item} />}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.soft },
  chip: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.offerBg,
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
  },
  chipText: { color: colors.offer, fontWeight: '600', fontSize: 13 },
  sync: {
    marginHorizontal: spacing.md,
    marginTop: 8,
    color: colors.offer,
    fontWeight: '600',
    fontSize: 13,
  },
  empty: { color: colors.muted, textAlign: 'center', marginTop: 40, lineHeight: 22 },
});
