import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton, Surface } from '../../src/components/ui';
import { statusLabel } from '../../src/lib/status';
import { getSession } from '../../src/lib/session';
import {
  completeListing,
  getListingById,
  listResponses,
  respondToListing,
} from '../../src/repository/listingsRepo';
import {
  countPendingOutbox,
  getActiveSyncLabel,
  startMahalleRealtime,
  syncMahalle,
} from '../../src/repository/syncRepo';
import { colors, radii, spacing } from '../../src/theme';
import type { Listing, ListingResponse } from '../../src/types';

export default function IlanDetayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [responses, setResponses] = useState<ListingResponse[]>([]);
  const [uid, setUid] = useState<string>('');
  const [displayName, setDisplayName] = useState('Komşu');
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [pendingOps, setPendingOps] = useState(0);
  const [syncLabel, setSyncLabel] = useState('');

  const refresh = useCallback(async () => {
    if (!id) {
      setLoading(false);
      return;
    }
    const s = await getSession();
    setUid(s.uid);
    setDisplayName(s.displayName);
    setSyncLabel(getActiveSyncLabel());
    setPendingOps(await countPendingOutbox());
    if (s.mahalleId) {
      try {
        await syncMahalle(s.mahalleId);
        setPendingOps(await countPendingOutbox());
      } catch {
        // yerel devam
      }
    }
    const row = await getListingById(id);
    setItem(row);
    setResponses(row ? await listResponses(row.id) : []);
    setLoading(false);
  }, [id]);

  useFocusEffect(
    useCallback(() => {
      refresh();
    }, [refresh]),
  );

  useEffect(() => {
    let stop: (() => void) | undefined;
    (async () => {
      const s = await getSession();
      if (!s.mahalleId) return;
      stop = startMahalleRealtime(s.mahalleId, () => {
        refresh();
      });
    })();
    return () => stop?.();
  }, [refresh]);

  async function onRespond(kind: 'reply' | 'accept' = 'reply') {
    if (!item || !uid) return;
    setBusy(true);
    try {
      const result = await respondToListing({
        listingId: item.id,
        from: { id: uid, displayName },
        message: message || (kind === 'accept' ? 'Kabul ediyorum' : 'Yanıtlandı'),
        kind,
      });
      setMessage('');
      if (result.queued) {
        Alert.alert(
          'Gönderilmeyi bekliyor',
          'Yanıt telefonda saklandı. İnternet gelince Ayşe ve diğer komşulara otomatik ulaşır.',
        );
      }
      await refresh();
    } catch (e) {
      Alert.alert('Yanıt', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  }

  async function onComplete() {
    if (!item || !uid) return;
    setBusy(true);
    try {
      await completeListing(item.id, uid);
      await refresh();
    } catch (e) {
      Alert.alert('Tamamla', e instanceof Error ? e.message : 'İşlem başarısız');
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <AppText variant="caption">İlan bulunamadı veya kaldırılmış.</AppText>
      </View>
    );
  }

  const isNeed = item.type === 'need';
  const isOwner = item.authorId === uid;
  const done = item.status === 'completed';

  return (
    <>
      <Stack.Screen options={{ title: isNeed ? 'İhtiyaç' : 'Teklif' }} />
      <ScrollView contentContainerStyle={styles.wrap} style={{ backgroundColor: colors.canvas }}>
        <View
          style={[
            styles.badge,
            { backgroundColor: isNeed ? colors.needBg : colors.offerBg },
          ]}
        >
          <AppText
            variant="label"
            style={{ color: isNeed ? colors.need : colors.offer }}
          >
            {isNeed ? 'İhtiyaç' : 'Teklif'}
          </AppText>
        </View>
        <AppText variant="display" style={{ fontSize: 24, lineHeight: 30, marginBottom: 8 }}>
          {item.title}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
          {item.authorName} · {statusLabel(item.status)}
        </AppText>
        {pendingOps > 0 ? (
          <View style={styles.pendingBanner} accessibilityRole="alert">
            <AppText variant="bodyStrong" style={{ color: colors.need, fontSize: 13 }}>
              Gönderilmeyi bekliyor ({pendingOps})
            </AppText>
            <AppText variant="caption" style={{ color: colors.need, marginTop: 2 }}>
              Bağlantı gelince diğer komşularla birleşir.
            </AppText>
          </View>
        ) : null}
        {!!syncLabel && (
          <AppText variant="caption" style={{ marginBottom: spacing.md, color: colors.mutedSoft }}>
            Senkron: {syncLabel}
          </AppText>
        )}
        {!!item.description && (
          <AppText variant="body" style={{ marginBottom: spacing.md, fontSize: 16, lineHeight: 24 }}>
            {item.description}
          </AppText>
        )}
        {!!item.imageUri && (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.photo}
            accessibilityLabel="İlan fotoğrafı"
          />
        )}

        <AppText variant="label" style={{ marginBottom: 8, color: colors.muted }}>
          Yanıtlar ({responses.length})
        </AppText>
        {responses.length === 0 ? (
          <AppText variant="caption" style={{ marginBottom: spacing.md }}>
            Henüz yanıt yok. Komşular yanıtlayınca burada görünür (senkron).
          </AppText>
        ) : (
          responses.map((r) => (
            <Surface key={r.id} style={styles.response}>
              <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
                {r.fromUserName}
                {r.kind === 'accept' ? ' · kabul' : ''}
              </AppText>
              <AppText variant="caption" style={{ marginTop: 4 }}>
                {r.message}
              </AppText>
            </Surface>
          ))
        )}

        {!isOwner && !done && (
          <View style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
            <TextInput
              style={styles.input}
              value={message}
              onChangeText={setMessage}
              placeholder="Kısa yanıt (telefon yazma)"
              placeholderTextColor={colors.mutedSoft}
              accessibilityLabel="Yanıt mesajı"
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label={busy ? '…' : 'Yanıtla'}
                  onPress={() => {
                    if (!busy) onRespond('reply');
                  }}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label={busy ? '…' : 'Kabul et'}
                  onPress={() => onRespond('accept')}
                  disabled={busy}
                  tone="offer"
                />
              </View>
            </View>
          </View>
        )}

        {isOwner && !done && (
          <View style={{ marginBottom: spacing.md }}>
            <PrimaryButton
              label={busy ? '…' : 'Tamamlandı olarak işaretle'}
              onPress={onComplete}
              disabled={busy}
            />
          </View>
        )}

        <Surface style={styles.tip}>
          <AppText variant="label" style={{ color: colors.muted, marginBottom: 4 }}>
            Güven ipucu
          </AppText>
          <AppText variant="caption">
            Tanımadığın komşuyla kalabalık yerde buluş. Numara kartta yok.
          </AppText>
        </Surface>
        <AppText variant="caption" style={styles.note}>
          Durum Açık → Yanıtlandı → Tamamlandı; çevrimdışı işlemler bağlanınca birleşir.
        </AppText>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
    marginBottom: 12,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.line,
    marginBottom: spacing.md,
  },
  response: { marginBottom: spacing.sm, shadowOpacity: 0, elevation: 0 },
  input: {
    minHeight: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 10 },
  tip: { marginBottom: spacing.md, shadowOpacity: 0, elevation: 0 },
  note: { lineHeight: 18 },
  pendingBanner: {
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
});
