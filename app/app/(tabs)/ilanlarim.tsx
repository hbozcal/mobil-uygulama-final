import * as Network from 'expo-network';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { getSession } from '../../src/lib/session';
import {
  closeListing,
  flushPendingDrafts,
  listByAuthor,
  listPendingDrafts,
} from '../../src/repository/listingsRepo';
import { colors, spacing } from '../../src/theme';
import type { Draft, Listing } from '../../src/types';

export default function IlanlarimScreen() {
  const [items, setItems] = useState<Listing[]>([]);
  const [pending, setPending] = useState<Draft[]>([]);

  const load = useCallback(async () => {
    const s = await getSession();
    if (s.mahalleId) {
      const net = await Network.getNetworkStateAsync();
      const online = !!net.isConnected && net.isInternetReachable !== false;
      if (online) {
        await flushPendingDrafts({
          uid: s.uid,
          displayName: s.displayName,
          mahalleId: s.mahalleId,
        });
      }
    }
    setItems(await listByAuthor(s.uid));
    setPending(await listPendingDrafts());
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  async function onClose(id: string) {
    const s = await getSession();
    await closeListing(id, s.uid);
    await load();
  }

  return (
    <View style={styles.wrap}>
      {pending.length > 0 && (
        <View style={styles.pendingBox}>
          <Text style={styles.pendingTitle}>Bekleyen taslak ({pending.length})</Text>
          <Text style={styles.pendingText}>
            Çevrimdışı kaydedildi. Bağlantı gelince Mahalle veya İlanlarım yenilenince otomatik yayınlanır.
          </Text>
        </View>
      )}
      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
        ListEmptyComponent={
          <Text style={styles.empty}>Henüz kendi ilanın yok.</Text>
        }
        renderItem={({ item }) => (
          <View>
            <ListingCard item={item} />
            {item.status === 'open' && (
              <Pressable style={styles.closeBtn} onPress={() => onClose(item.id)}>
                <Text style={styles.closeText}>Tamamlandı olarak işaretle</Text>
              </Pressable>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.soft },
  pendingBox: {
    margin: spacing.md,
    marginBottom: 0,
    backgroundColor: colors.needBg,
    borderRadius: 10,
    padding: spacing.md,
  },
  pendingTitle: { fontWeight: '700', color: colors.need },
  pendingText: { color: colors.need, marginTop: 4, fontSize: 13 },
  empty: { textAlign: 'center', color: colors.muted, marginTop: 40 },
  closeBtn: {
    backgroundColor: colors.ink,
    marginBottom: spacing.md,
    marginTop: -4,
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
  },
  closeText: { color: colors.white, fontWeight: '700' },
});
