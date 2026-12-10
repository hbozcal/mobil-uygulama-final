import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import * as Network from 'expo-network';
import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { AppText, PrimaryButton, SecondaryButton } from '../src/components/ui';
import {
  listCities,
  listDistricts,
  listMahalle,
} from '../src/data/neighborhoods';
import { GEO } from '../src/lib/geoPolicy';
import { resolveNeighborhoodFromDevice } from '../src/lib/locationMahalle';
import { loadNeighborhoodsWithFallback } from '../src/lib/neighborhoods';
import {
  ensureSessionToken,
  getSession,
  mergeAndStoreApiSession,
  nextOnboardingHref,
  updateSession,
} from '../src/lib/session';
import { seedIfEmpty } from '../src/repository/listingsRepo';
import { reportSilent } from '../src/lib/reportError';
import { getApiBaseUrl } from '../src/services/apiConfig';
import { verifyNeighborhood } from '../src/services/neighborhoodsApi';
import { colors, elevation, fonts, radii, spacing, touch } from '../src/theme';
import type { Neighborhood } from '../src/types';

type Step = 'city' | 'district' | 'mahalle' | 'invite';

/** Prototip / ders: API olmasa da bu kodlarla mahalle adımı geçer */
const DEMO_INVITE_CODES = new Set(['123456', 'DEMO', 'BF3BA0']);

/**
 * Sahibinden tarzı: Şehir → İlçe → Mahalle (+ opsiyonel konum / davet kodu).
 */
export default function MahalleSecScreen() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [gate, setGate] = useState<'loading' | 'redirect' | 'ok'>('loading');
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('city');
  const [city, setCity] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [picked, setPicked] = useState<Neighborhood | null>(null);
  const [inviteCode, setInviteCode] = useState('');
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [filterQ, setFilterQ] = useState('');

  useEffect(() => {
    (async () => {
      const s = await getSession();
      const next = nextOnboardingHref(s);
      if (next !== '/mahalle-sec' && next !== '/(tabs)') {
        setRedirectTo(next);
        setGate('redirect');
        return;
      }
      setGate('ok');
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

  const cities = useMemo(() => listCities(neighborhoods), [neighborhoods]);
  const districts = useMemo(
    () => (city ? listDistricts(city, neighborhoods) : []),
    [city, neighborhoods],
  );
  const mahalleler = useMemo(
    () =>
      city && district ? listMahalle(city, district, neighborhoods) : [],
    [city, district, neighborhoods],
  );

  const q = filterQ.trim().toLocaleLowerCase('tr-TR');
  const visibleCities = !q
    ? cities
    : cities.filter((c) => c.toLocaleLowerCase('tr-TR').includes(q));
  const visibleDistricts = !q
    ? districts
    : districts.filter((d) => d.toLocaleLowerCase('tr-TR').includes(q));
  const visibleMahalle = !q
    ? mahalleler
    : mahalleler.filter(
        (n) =>
          n.name.toLocaleLowerCase('tr-TR').includes(q) ||
          n.district.toLocaleLowerCase('tr-TR').includes(q),
      );

  if (gate === 'redirect' && redirectTo) {
    return <Redirect href={redirectTo as Href} />;
  }

  if (gate === 'loading') {
    return (
      <View style={[styles.wrap, { justifyContent: 'center', alignItems: 'center' }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  async function finishWithMahalle(
    n: Neighborhood,
    verified: boolean,
    apiSession?: Awaited<ReturnType<typeof verifyNeighborhood>>['session'],
  ) {
    const patch = {
      mahalleId: n.id,
      mahalleVerified: verified,
      city: n.city,
      district: n.district,
      h3Index: n.h3Index,
      browseRadiusMeters: GEO.BASE_RADIUS_M,
      radiusTier: 1 as const,
    };
    if (apiSession) {
      await mergeAndStoreApiSession({ ...apiSession, ...patch });
    } else {
      await updateSession(patch);
    }
    try {
      await seedIfEmpty(n.id);
    } catch (e) {
      reportSilent(e, { where: 'mahalle-sec.seedIfEmpty' });
    }
    router.replace('/(tabs)' as Href);
  }

  async function confirmWithCode() {
    if (!picked) return;
    const code = inviteCode.trim();
    if (!code) {
      await continueWithoutCode();
      return;
    }

    setBusy(true);
    try {
      const demoOk = DEMO_INVITE_CODES.has(code.toUpperCase());
      // Prototip kodları API beklemeden doğrulanmış say — hub kapalıysa da ilerlensin
      if (demoOk) {
        await finishWithMahalle(picked, true);
        return;
      }

      const net = await Network.getNetworkStateAsync();
      const online = !!net.isConnected && net.isInternetReachable !== false;

      if (!online || !getApiBaseUrl()) {
        Alert.alert(
          'Davet kodu',
          'Çevrimdışı veya API yok. Prototip için 123456 yaz veya “Kodsuz devam et”.',
        );
        return;
      }

      try {
        await ensureSessionToken();
        const result = await verifyNeighborhood({
          mahalleId: picked.id,
          inviteCode: code,
        });
        if (result.ok) {
          await finishWithMahalle(picked, true, result.session);
          return;
        }
      } catch (e) {
        reportSilent(e, { where: 'mahalle-sec.verifyNeighborhood' });
      }

      Alert.alert(
        'Davet kodu',
        'Kod geçersiz. Prototip için 123456 yaz veya “Kodsuz devam et”.',
      );
    } finally {
      setBusy(false);
    }
  }

  async function continueWithoutCode() {
    if (!picked || busy) return;
    setBusy(true);
    try {
      await finishWithMahalle(picked, false);
    } finally {
      setBusy(false);
    }
  }

  async function useDeviceLocation() {
    setGpsBusy(true);
    try {
      const result = await resolveNeighborhoodFromDevice();
      if (!result.ok) {
        Alert.alert('Konum', result.message);
        return;
      }
      Alert.alert(
        'Mahallen bulundu',
        `${result.neighborhood.city} / ${result.neighborhood.district} / ${result.neighborhood.name}\nAlgı: ${result.placeHint}\n\nTam adres saklanmaz. Görünürlük ~${GEO.BASE_RADIUS_M / 1000} km (H3 hücre).`,
        [
          { text: 'Elle seç', style: 'cancel' },
          {
            text: 'Bu mahalle',
            onPress: () => {
              setPicked(result.neighborhood);
              setCity(result.neighborhood.city);
              setDistrict(result.neighborhood.district);
              setStep('invite');
            },
          },
        ],
      );
    } finally {
      setGpsBusy(false);
    }
  }

  function goBackStep() {
    setFilterQ('');
    if (step === 'invite') {
      setPicked(null);
      setStep('mahalle');
      return;
    }
    if (step === 'mahalle') {
      setDistrict(null);
      setStep('district');
      return;
    }
    if (step === 'district') {
      setCity(null);
      setStep('city');
    }
  }

  if (step === 'invite' && picked) {
    return (
      <View style={styles.wrap}>
        <Pressable
          onPress={goBackStep}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Geri"
          style={styles.backRow}
        >
          <Ionicons name="chevron-back" size={20} color={colors.ink} />
          <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
            Geri
          </AppText>
        </Pressable>
        <AppText variant="caption" style={styles.crumb}>
          {picked.city} › {picked.district} › {picked.name}
        </AppText>
        <AppText variant="title" style={{ marginBottom: spacing.sm }}>
          Davet kodu
        </AppText>
        <AppText variant="caption" style={styles.lead}>
          İsteğe bağlı. Prototip kod: 123456 — veya kodsuz devam et. Görünürlük ~{GEO.BASE_RADIUS_M / 1000}{' '}
          km; 48s yanıtsızsa ~{GEO.EXPANDED_RADIUS_M / 1000} km.
        </AppText>
        <TextInput
          style={styles.codeInput}
          value={inviteCode}
          onChangeText={setInviteCode}
          placeholder="123456 veya boş bırak"
          placeholderTextColor={colors.mutedSoft}
          autoCapitalize="characters"
          autoCorrect={false}
          accessibilityLabel="Davet kodu"
        />
        <PrimaryButton
          label={busy ? 'Kaydediliyor…' : 'Doğrula ve devam et'}
          onPress={confirmWithCode}
          disabled={busy}
        />
        <View style={{ marginTop: 10 }}>
          <SecondaryButton
            label={busy ? '…' : 'Kodsuz devam et'}
            onPress={continueWithoutCode}
          />
        </View>
      </View>
    );
  }

  const title =
    step === 'city'
      ? 'Şehir seç'
      : step === 'district'
        ? 'İlçe seç'
        : 'Mahalle seç';

  const searchPlaceholder =
    step === 'city'
      ? 'Şehir ara'
      : step === 'district'
        ? 'İlçe ara'
        : 'Mahalle ara';

  return (
    <View style={styles.wrap}>
      {step !== 'city' ? (
        <Pressable
          onPress={goBackStep}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Önceki adım"
          style={styles.backRow}
        >
          <Ionicons name="chevron-back" size={20} color={colors.ink} />
          <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
            Geri
          </AppText>
        </Pressable>
      ) : null}

      <AppText variant="caption" style={styles.crumb}>
        {step === 'city' && '1 / 3 · Şehir'}
        {step === 'district' && `2 / 3 · ${city}`}
        {step === 'mahalle' && `3 / 3 · ${city} › ${district}`}
      </AppText>

      <AppText variant="title" style={{ marginBottom: spacing.sm }}>
        {title}
      </AppText>
      <AppText variant="caption" style={styles.lead}>
        81 ilin tamamı listelenir. Sahibinden gibi şehir → ilçe → mahalle. Konum yalnız
        eşleme için; tam adres saklanmaz. Akışta ~{GEO.BASE_RADIUS_M / 1000} km (H3).
      </AppText>

      {step === 'city' ? (
        <PrimaryButton
          label={gpsBusy ? 'Mahallen bulunuyor…' : 'Konumumu kullan'}
          onPress={useDeviceLocation}
          disabled={gpsBusy || loading}
          tone="offer"
        />
      ) : null}

      <TextInput
        style={[styles.search, step === 'city' && { marginTop: spacing.md }]}
        value={filterQ}
        onChangeText={setFilterQ}
        placeholder={searchPlaceholder}
        placeholderTextColor={colors.mutedSoft}
        accessibilityLabel={searchPlaceholder}
      />

      {loading ? (
        <ActivityIndicator color={colors.ink} style={{ marginTop: spacing.lg }} />
      ) : null}

      {step === 'city' ? (
        <FlatList
          data={visibleCities}
          keyExtractor={(c) => c}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
              onPress={() => {
                setCity(item);
                setFilterQ('');
                setStep('district');
              }}
              accessibilityRole="button"
              accessibilityLabel={item}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="business-outline" size={20} color={colors.offer} />
              </View>
              <AppText variant="headline" style={{ flex: 1 }}>
                {item}
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          )}
          ListEmptyComponent={
            <AppText variant="caption" style={styles.empty}>
              Şehir bulunamadı.
            </AppText>
          }
        />
      ) : null}

      {step === 'district' ? (
        <FlatList
          data={visibleDistricts}
          keyExtractor={(d) => d}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
              onPress={() => {
                setDistrict(item);
                setFilterQ('');
                setStep('mahalle');
              }}
              accessibilityRole="button"
              accessibilityLabel={item}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="map-outline" size={20} color={colors.offer} />
              </View>
              <AppText variant="headline" style={{ flex: 1 }}>
                {item}
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          )}
          ListEmptyComponent={
            <AppText variant="caption" style={styles.empty}>
              İlçe bulunamadı.
            </AppText>
          }
        />
      ) : null}

      {step === 'mahalle' ? (
        <FlatList
          data={visibleMahalle}
          keyExtractor={(n) => n.id}
          keyboardShouldPersistTaps="handled"
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
              onPress={() => {
                setPicked(item);
                setStep('invite');
              }}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.district}`}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="location-outline" size={20} color={colors.offer} />
              </View>
              <View style={{ flex: 1 }}>
                <AppText variant="headline">{item.name}</AppText>
                <AppText variant="caption" style={{ marginTop: 4 }}>
                  {item.district} · ~{GEO.BASE_RADIUS_M / 1000} km
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          )}
          ListEmptyComponent={
            <AppText variant="caption" style={styles.empty}>
              Mahalle bulunamadı.
            </AppText>
          }
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, backgroundColor: colors.canvas },
  lead: { marginBottom: spacing.md, lineHeight: 22 },
  crumb: {
    marginBottom: spacing.sm,
    color: colors.offer,
    fontFamily: fonts.semibold,
  },
  empty: { textAlign: 'center', marginTop: spacing.lg },
  search: {
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    marginBottom: spacing.md,
    color: colors.ink,
    fontFamily: fonts.regular,
    fontSize: 15,
  },
  backRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginBottom: spacing.sm },
  codeInput: {
    minHeight: touch.min,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: fonts.semibold,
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
