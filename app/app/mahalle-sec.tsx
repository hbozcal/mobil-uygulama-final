import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import * as Network from 'expo-network';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton } from '../src/components/ui';
import { loadNeighborhoodsWithFallback } from '../src/lib/neighborhoods';
import {
  ensureSessionToken,
  getSession,
  mergeAndStoreApiSession,
  needsDisplayNameSetup,
  updateSession,
} from '../src/lib/session';
import { seedIfEmpty } from '../src/repository/listingsRepo';
import { verifyNeighborhood } from '../src/services/neighborhoodsApi';
import { getApiBaseUrl } from '../src/services/apiConfig';
import { colors, elevation, radii, spacing, touch } from '../src/theme';
import type { Neighborhood } from '../src/types';

export default function MahalleSecScreen() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [gate, setGate] = useState<'loading' | 'name' | 'ok'>('loading');
  const [picked, setPicked] = useState<Neighborhood | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setGate(needsDisplayNameSetup(s) ? 'name' : 'ok');
    })();
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      const list = await loadNeighborhoodsWithFallback();
      if (alive) {
        setNeighborhoods(list);
        setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  if (gate === 'name') {
    return <Redirect href={'/profil-ad' as Href} />;
  }

  if (gate === 'loading') {
    return (
      <View style={[styles.wrap, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  async function finishWithMahalle(
    mahalleId: string,
    verified: boolean,
    apiSession?: Awaited<ReturnType<typeof verifyNeighborhood>>['session'],
  ) {
    if (apiSession) {
      await mergeAndStoreApiSession(apiSession);
    } else {
      await updateSession({
        mahalleId,
        mahalleVerified: verified ? true : false,
      });
    }
    await seedIfEmpty(mahalleId);
    router.replace('/(tabs)');
  }

  async function confirmWithCode() {
    if (!picked) return;
    const code = inviteCode.trim();
    if (!code) {
      Alert.alert('Davet kodu', 'Mahalle yöneticisinden aldığın kodu gir.');
      return;
    }

    const net = await Network.getNetworkStateAsync();
    const online = !!net.isConnected && net.isInternetReachable !== false;

    if (!online || !getApiBaseUrl()) {
      await finishWithMahalle(picked.id, false);
      return;
    }

    setBusy(true);
    try {
      await ensureSessionToken();
      const result = await verifyNeighborhood({
        mahalleId: picked.id,
        inviteCode: code,
      });
      if (!result.ok) {
        Alert.alert('Davet kodu', 'Kod geçersiz. Yöneticiden doğru kodu iste.');
        return;
      }
      await finishWithMahalle(picked.id, true, result.session);
    } catch (e) {
      Alert.alert('Doğrulama', e instanceof Error ? e.message : 'Kod doğrulanamadı');
    } finally {
      setBusy(false);
    }
  }

  async function continueOfflineUnverified() {
    if (!picked) return;
    Alert.alert(
      'Çevrimdışı seçim',
      'Mahalle kaydedilir ancak doğrulanmaz. Akışta bir uyarı görünür; internet gelince davet kodunu girmen gerekir.',
      [
        { text: 'Vazgeç', style: 'cancel' },
        {
          text: 'Devam et',
          onPress: () => finishWithMahalle(picked.id, false),
        },
      ],
    );
  }

  if (picked) {
    return (
      <View style={styles.wrap}>
        <Pressable
          onPress={() => {
            setPicked(null);
            setInviteCode('');
          }}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Mahalle listesine dön"
          style={styles.backRow}
        >
          <Ionicons name="chevron-back" size={20} color={colors.ink} />
          <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
            Geri
          </AppText>
        </Pressable>
        <AppText variant="title" style={{ marginBottom: spacing.sm }}>
          Davet kodu
        </AppText>
        <AppText variant="caption" style={styles.lead}>
          {picked.name} ({picked.city}) için yönetici davet kodunu gir. Kod olmadan mahalle
          doğrulanmış sayılmaz.
        </AppText>
        <TextInput
          style={styles.codeInput}
          value={inviteCode}
          onChangeText={setInviteCode}
          placeholder="Örn. BF3BA0"
          placeholderTextColor={colors.mutedSoft}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel="Davet kodu"
        />
        <PrimaryButton
          label={busy ? '…' : 'Doğrula ve devam et'}
          onPress={confirmWithCode}
          disabled={busy}
        />
        <View style={{ marginTop: 10 }}>
          <SecondaryButton
            label="Çevrimdışıyım — sonra doğrularım"
            onPress={continueOfflineUnverified}
          />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.wrap}>
      <AppText variant="title" style={{ marginBottom: spacing.sm }}>
        Mahalleni seç
      </AppText>
      <AppText variant="caption" style={styles.lead}>
        Konum kapalı kalır. İlanlar yalnız seçtiğin mahalleye düşer; ardından davet kodu istenir.
      </AppText>
      {loading ? (
        <ActivityIndicator color={colors.ink} style={{ marginTop: spacing.lg }} />
      ) : null}
      {neighborhoods.map((n) => (
        <Pressable
          key={n.id}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
          onPress={() => setPicked(n)}
          accessibilityRole="button"
          accessibilityLabel={`${n.name}, ${n.city}`}
        >
          <View style={styles.rowIcon}>
            <Ionicons name="location-outline" size={20} color={colors.offer} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="headline">{n.name}</AppText>
            <AppText variant="caption" style={{ marginTop: 4 }}>
              {n.city}
            </AppText>
          </View>
          <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, backgroundColor: colors.canvas },
  lead: { marginBottom: spacing.lg, lineHeight: 22 },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: spacing.md },
  codeInput: {
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: 'Inter_600SemiBold',
    fontSize: 18,
    letterSpacing: 2,
    marginBottom: spacing.md,
  },
  row: {
    minHeight: touch.min + 8,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    marginBottom: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    ...elevation.card,
  },
  rowIcon: {
    width: 40,
    height: 40,
    borderRadius: radii.md,
    backgroundColor: colors.offerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
});