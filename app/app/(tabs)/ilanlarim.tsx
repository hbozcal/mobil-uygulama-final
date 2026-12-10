import { Ionicons } from '@expo/vector-icons';
import * as Network from 'expo-network';
import { type Href, router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Platform, Pressable, StyleSheet, View } from 'react-native';
import { ListingCard } from '../../src/components/ListingCard';
import { AppText, PrimaryButton, SecondaryButton } from '../../src/components/ui';
import {
  isPushEnabledLocally,
  registerPushNotifications,
  unregisterPushNotifications,
} from '../../src/lib/push';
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
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);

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
    setPushEnabled(await isPushEnabledLocally());
  }, []);

  async function togglePush() {
    setPushBusy(true);
    try {
      if (pushEnabled) {
        await unregisterPushNotifications();
        setPushEnabled(false);
        Alert.alert('Bildirimler', 'Push bildirimleri kapatıldı.');
      } else {
        const result = await registerPushNotifications();
        setPushEnabled(result.enabled);
        if (result.stub) {
          Alert.alert(
            'Bildirimler',
            'Bildirimler açıldı (yerel). Tam push için derlenmiş uygulama gerekir; yanıtlar için hazırlık yapıldı.',
          );
        } else if (result.enabled) {
          Alert.alert('Bildirimler', 'İlanına yanıt gelince haber veririz.');
        } else {
          Alert.alert('Bildirimler', 'İzin verilmedi. Ayarlardan bildirimleri açabilirsin.');
        }
      }
    } catch (e) {
      Alert.alert('Bildirimler', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setPushBusy(false);
    }
  }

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
        initialNumToRender={6}
        maxToRenderPerBatch={8}
        windowSize={7}
        updateCellsBatchingPeriod={50}
        removeClippedSubviews={Platform.OS !== 'web'}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="document-text-outline" size={36} color={colors.mutedSoft} />
            <AppText variant="caption" style={styles.empty}>
              Henüz kendi ilanın yok. İlan ver sekmesinden ekleyebilirsin.
            </AppText>
          </View>
        }
        ListFooterComponent={
          <View style={styles.footerBlocks}>
            <Pressable
              onPress={() => router.push('/ilerleme' as Href)}
              style={({ pressed }) => [styles.roadmapLink, pressed && { opacity: 0.9 }]}
              accessibilityRole="button"
              accessibilityLabel="İlerleyiş ve yol haritası"
            >
              <Ionicons name="map-outline" size={18} color={colors.offer} />
              <AppText variant="bodyStrong" style={{ flex: 1, fontSize: 14, color: colors.offer }}>
                İlerleyiş / yol haritası
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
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
            <AppText variant="caption" style={{ color: colors.mutedSoft, marginTop: 4 }}>
              Bildirim: {pushEnabled ? 'açık — yalnızca kendi ilanına yanıt' : 'kapalı'}
            </AppText>
            <View style={{ marginTop: 10 }}>
              <SecondaryButton
                label={pushBusy ? '…' : pushEnabled ? 'Bildirimleri kapat' : 'Bildirimleri aç'}
                onPress={togglePush}
              />
            </View>
          </View>
          </View>
        }
        renderItem={({ item }) => (
          <View>
            <ListingCard
              item={item}
              onPress={() => router.push(`/ilan/${item.id}` as Href)}
            />
            {item.status !== 'completed' && (
              <View style={{ marginBottom: spacing.md, marginTop: -2, gap: 8 }}>
                <View style={styles.ownerRow}>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="Düzenle"
                      onPress={() => router.push(`/ilan/${item.id}/duzenle` as Href)}
                    />
                  </View>
                  <View style={{ flex: 1 }}>
                    <SecondaryButton
                      label="Detay"
                      onPress={() => router.push(`/ilan/${item.id}` as Href)}
                    />
                  </View>
                </View>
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
  footerBlocks: { gap: spacing.sm },
  roadmapLink: {
    marginTop: spacing.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  privacy: {
    marginTop: 0,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.lg,
    padding: spacing.md,
  },
  privacyTitle: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  ownerRow: { flexDirection: 'row', gap: 10 },
});
