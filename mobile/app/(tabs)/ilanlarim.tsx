import { Ionicons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { AppText, PrimaryButton } from '../../src/components/ui';
import { getSession } from '../../src/lib/session';
import {
  closeListing,
  flushPendingDrafts,
  listByAuthor,
  listPendingDrafts,
} from '../../src/repository/listingsRepo';
import { startMahalleRealtime, syncMahalle } from '../../src/repository/syncRepo';
import { colors, radii, spacing } from '../../src/theme';
import type { Draft, Listing } from '../../src/types';

export default function IlanlarimScreen() {
  const [items, setItems] = useState<Listing[]>([]);
  const [pending, setPending] = useState<Draft[]>([]);
  const [mahalleId, setMahalleId] = useState<string | null>(null);

  const load = useCallback(async () => {
    const s = await getSession();
    if (s.mahalleId) {
      setMahalleId(s.mahalleId);
      const net = await Network.getNetworkStateAsync();
      const online = !!net.isConnected && net.isInternetReachable !== false;
      if (online) {
        await flushPendingDrafts({
          uid: s.uid,
          displayName: s.displayName,
          mahalleId: s.mahalleId,
        });
        await syncMahalle(s.mahalleId);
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

  useEffect(() => {
    if (!mahalleId) return;
    return startMahalleRealtime(mahalleId, () => {
      load();
    });
  }, [mahalleId, load]);

  async function onClose(id: string) {
    const s = await getSession();
    await closeListing(id, s.uid);
    await load();
  }

  return (
    <View style={styles.wrap}>
      {pending.length > 0 && (
        <View style={styles.pendingBox} accessibilityRole="summary">
          <Ionicons name="time-outline" size={18} color={colors.need} />
          <View style={{ flex: 1 }}>
            <AppText variant="bodyStrong" style={{ color: colors.need }}>
              Yayın bekleyen ({pending.length})
            </AppText>
            <AppText variant="caption" style={{ color: colors.need, marginTop: 4 }}>
              Çevrimdışı kaydedildi. Bağlantı gelince otomatik yayınlanır.
            </AppText>
          </View>
        </View>
      )}

      <FlatList
        data={items}
        keyExtractor={(i) => i.id}
        contentContainerStyle={{ padding: spacing.md, paddingBottom: 40 }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={36} color={colors.mutedSoft} />
            <AppText variant="caption" style={styles.empty}>
              Henüz kendi ilanın yok. İlan ver sekmesinden ekleyebilirsin.
            </AppText>
          </View>
        }
        ListFooterComponent={
          <View style={styles.privacy}>
            <View style={styles.privacyTitle}>
              <Ionicons name="lock-closed-outline" size={16} color={colors.ink} />
              <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                Gizlilik
              </AppText>
            </View>
            <AppText variant="caption" style={{ marginTop: 6, color: colors.mutedSoft }}>
              Hassas konum: kapalı (varsayılan)
            </AppText>
            <AppText variant="caption" style={{ color: colors.mutedSoft }}>
              Bildirim: yalnızca kendi ilanına yanıt
            </AppText>
          </View>
        }
        renderItem={({ item }) => (
          <View>
            <ListingCard
              item={item}
              onPress={() => router.push(`/ilan/${item.id}` as Href)}
            />
            {item.status !== 'completed' && (
              <View style={{ marginBottom: spacing.md, marginTop: -2 }}>
                <PrimaryButton
                  label="Tamamlandı olarak işaretle"
                  onPress={() => onClose(item.id)}
                />
              </View>
            )}
          </View>
        )}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, backgroundColor: colors.canvas },
  pendingBox: {
    margin: spacing.md,
    marginBottom: 0,
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 12, paddingHorizontal: 24 },
  empty: { textAlign: 'center', lineHeight: 22 },
  privacy: {
    marginTop: spacing.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  privacyTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
});
