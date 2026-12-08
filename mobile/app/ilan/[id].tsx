import { Stack, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { AppText, Field, PrimaryButton, SecondaryButton, Surface } from '../../src/components/ui';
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
  const [uid, setUid] = useState('');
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
        // yerel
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
          'Yanıt telefonda saklandı. İnternet gelince diğer cihazlara ulaşır.',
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
            {isNeed ? 'İhtiyaç' : 'Teklif'} · {statusLabel(item.status)}
          </AppText>
        </View>

        <AppText variant="display" style={{ marginTop: spacing.md, fontSize: 24 }}>
          {item.title}
        </AppText>
        <AppText variant="body" style={{ marginTop: spacing.sm, lineHeight: 22 }}>
          {item.description}
        </AppText>
        {!!item.imageUri && (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.photo}
            accessibilityLabel="İlan fotoğrafı"
          />
        )}
        <AppText variant="caption" style={{ marginTop: spacing.sm }}>
          {item.authorName} · {syncLabel}
          {pendingOps > 0 ? ` · ${pendingOps} bekleyen` : ''}
        </AppText>

        <AppText variant="headline" style={{ marginTop: spacing.lg, marginBottom: spacing.sm }}>
          Yanıtlar
        </AppText>
        {responses.length === 0 ? (
          <AppText variant="caption">Henüz yanıt yok.</AppText>
        ) : (
          responses.map((r) => (
            <Surface key={r.id} style={{ marginBottom: spacing.sm }}>
              <AppText variant="bodyStrong">{r.fromUserName}</AppText>
              <AppText variant="body" style={{ marginTop: 4 }}>
                {r.message}
              </AppText>
              <AppText variant="caption" style={{ marginTop: 4 }}>
                {r.kind}
              </AppText>
            </Surface>
          ))
        )}

        {!done && !isOwner ? (
          <View style={{ marginTop: spacing.lg }}>
            <Field
              value={message}
              onChangeText={setMessage}
              placeholder="Yanıt yaz…"
              multiline
              style={{ minHeight: 80, textAlignVertical: 'top', paddingTop: 12, marginBottom: spacing.sm }}
            />
            <PrimaryButton
              label={busy ? 'Gönderiliyor…' : 'Yanıtla'}
              onPress={() => onRespond('reply')}
              disabled={busy}
            />
            <View style={{ height: spacing.sm }} />
            <SecondaryButton
              label="Kabul et"
              onPress={() => onRespond('accept')}
              disabled={busy}
            />
          </View>
        ) : null}

        {!done && isOwner ? (
          <View style={{ marginTop: spacing.lg }}>
            <PrimaryButton
              label={busy ? '…' : 'Tamamlandı işaretle'}
              onPress={onComplete}
              disabled={busy}
              tone="offer"
            />
          </View>
        ) : null}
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
  wrap: { padding: spacing.lg, paddingBottom: 48 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.sm,
  },
  photo: {
    marginTop: spacing.md,
    width: '100%',
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.soft,
  },
});
