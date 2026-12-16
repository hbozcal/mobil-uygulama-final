import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  KeyboardAvoidingView,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PrimaryButton } from '../src/components/ui';
import { ConfirmModal } from '../src/components/ui/ConfirmModal';
import {
  listCities,
  listDistricts,
  listMahalle,
} from '../src/data/neighborhoods';
import { t } from '../src/i18n';
import { GEO } from '../src/lib/geoPolicy';
import { resolveNeighborhoodFromDevice } from '../src/lib/locationMahalle';
import { loadNeighborhoodsWithFallback } from '../src/lib/neighborhoods';
import { withTimeout } from '../src/lib/withTimeout';
import {
  getSession,
  nextOnboardingHref,
  updateSession,
} from '../src/lib/session';
import { seedIfEmpty } from '../src/repository/listingsRepo';
import { reportSilent } from '../src/lib/reportError';
import { useFormKeyboard } from '../src/lib/useFormKeyboard';
import { useUiToastStore } from '../src/store/uiToastStore';
import { colors, elevation, fonts, radii, spacing, touch } from '../src/theme';
import type { Neighborhood } from '../src/types';

type Step = 'city' | 'district' | 'mahalle';

type FoundConfirm = {
  neighborhood: Neighborhood;
  placeHint: string;
};

/**
 * Sahibinden tarzı: Şehir → İlçe → Mahalle.
 * Konum doğrulama isteğe bağlı (GPS ile seçim veya ana sayfa / ayarlar).
 */
export default function MahalleSecScreen() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>([]);
  const [loading, setLoading] = useState(true);
  const [gate, setGate] = useState<'loading' | 'redirect' | 'ok'>('loading');
  const [redirectTo, setRedirectTo] = useState<string | null>(null);
  const [step, setStep] = useState<Step>('city');
  const [city, setCity] = useState<string | null>(null);
  const [district, setDistrict] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [gpsBusy, setGpsBusy] = useState(false);
  const [filterQ, setFilterQ] = useState('');
  const [foundConfirm, setFoundConfirm] = useState<FoundConfirm | null>(null);
  const toast = useUiToastStore((s) => s.show);
  const kb = useFormKeyboard();
  const insets = useSafeAreaInsets();
  const mountedRef = useRef(true);
  const finishLock = useRef(false);
  const gpsLock = useRef(false);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const s = await withTimeout(getSession(), 8_000, 'session-timeout');
        if (!alive) return;
        const next = nextOnboardingHref(s);
        if (next !== '/mahalle-sec' && next !== '/(tabs)') {
          setRedirectTo(next);
          setGate('redirect');
          return;
        }
        setGate('ok');
      } catch (e) {
        reportSilent(e, { where: 'mahalle-sec.gate' });
        if (alive) setGate('ok');
      }
    })();
    return () => {
      alive = false;
    };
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

  async function finishWithMahalle(n: Neighborhood, verified: boolean) {
    if (finishLock.current) return;
    finishLock.current = true;
    setBusy(true);
    try {
      await withTimeout(
        updateSession({
          mahalleId: n.id,
          mahalleVerified: verified,
          city: n.city,
          district: n.district,
          h3Index: n.h3Index,
          browseRadiusMeters: GEO.BASE_RADIUS_M,
          radiusTier: 1 as const,
        }),
        10_000,
        'mahalle-save-timeout',
      );
      if (!mountedRef.current) return;
      try {
        await seedIfEmpty(n.id);
      } catch (e) {
        reportSilent(e, { where: 'mahalle-sec.seedIfEmpty' });
      }
      if (!mountedRef.current) return;
      router.replace('/(tabs)' as Href);
    } catch (e) {
      finishLock.current = false;
      reportSilent(e, { where: 'mahalle-sec.finish' });
      if (mountedRef.current) toast(t('common.failed'));
    } finally {
      if (mountedRef.current) setBusy(false);
    }
  }

  async function useDeviceLocation() {
    if (gpsLock.current || finishLock.current) return;
    gpsLock.current = true;
    setGpsBusy(true);
    try {
      const catalog =
        neighborhoods.length > 0 ? neighborhoods : await loadNeighborhoodsWithFallback();
      const result = await resolveNeighborhoodFromDevice(catalog);
      if (!mountedRef.current || finishLock.current) return;
      if (!result.ok) {
        toast(result.message || t('mahalleSec.locUnknown'));
        return;
      }
      setFoundConfirm({
        neighborhood: result.neighborhood,
        placeHint: result.placeHint,
      });
    } catch (e) {
      reportSilent(e, { where: 'mahalle-sec.useDeviceLocation' });
      if (mountedRef.current) toast(t('mahalleSec.locTimeout'));
    } finally {
      gpsLock.current = false;
      if (mountedRef.current) setGpsBusy(false);
    }
  }

  async function acceptFoundMahalle() {
    if (!foundConfirm || busy) return;
    const n = foundConfirm.neighborhood;
    setFoundConfirm(null);
    setBusy(true);
    try {
      // GPS ile bulunan mahalle doğrudan doğrulanmış sayılır
      await finishWithMahalle(n, true);
    } finally {
      setBusy(false);
    }
  }

  function goBackStep() {
    setFilterQ('');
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

  const foundModal = (
    <ConfirmModal
      visible={!!foundConfirm}
      title={t('mahalleSec.foundTitle')}
      message={
        foundConfirm
          ? t('mahalleSec.foundBody', {
              city: foundConfirm.neighborhood.city,
              district: foundConfirm.neighborhood.district,
              name: foundConfirm.neighborhood.name,
              hint: foundConfirm.placeHint,
              baseKm: GEO.BASE_RADIUS_M / 1000,
            })
          : ''
      }
      confirmLabel={t('mahalleSec.foundUse')}
      cancelLabel={t('mahalleSec.foundManual')}
      busy={busy}
      onCancel={() => {
        if (!busy) setFoundConfirm(null);
      }}
      onConfirm={() => {
        void acceptFoundMahalle();
      }}
    />
  );

  const title =
    step === 'city'
      ? t('mahalleSec.pickCity')
      : step === 'district'
        ? t('mahalleSec.pickDistrict')
        : t('mahalleSec.pickMahalle');

  const searchPlaceholder =
    step === 'city'
      ? t('mahalleSec.searchCity')
      : step === 'district'
        ? t('mahalleSec.searchDistrict')
        : t('mahalleSec.searchMahalle');

  const listBottom = spacing.xl + insets.bottom + kb.androidInset;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={kb.behavior}
      keyboardVerticalOffset={kb.keyboardVerticalOffset}
    >
    <View style={[styles.wrap, { paddingBottom: Math.max(spacing.lg, insets.bottom) }]}>
      {foundModal}
      {step !== 'city' ? (
        <Pressable
          onPress={goBackStep}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel={t('mahalleSec.backA11y')}
          style={styles.backIcon}
        >
          <Ionicons name="chevron-back" size={22} color={colors.ink} />
        </Pressable>
      ) : null}

      <AppText variant="caption" style={styles.crumb}>
        {step === 'city' && t('mahalleSec.stepCity')}
        {step === 'district' && t('mahalleSec.stepDistrict', { city: city ?? '' })}
        {step === 'mahalle' &&
          t('mahalleSec.stepMahalle', { city: city ?? '', district: district ?? '' })}
      </AppText>

      <AppText variant="title" style={{ marginBottom: spacing.sm }}>
        {title}
      </AppText>
      <AppText variant="caption" style={styles.lead}>
        {t('mahalleSec.pickLead', { baseKm: GEO.BASE_RADIUS_M / 1000 })}
      </AppText>

      {step === 'city' ? (
        <PrimaryButton
          label={gpsBusy ? t('mahalleSec.locating') : t('mahalleSec.useLocation')}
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
          style={styles.list}
          data={visibleCities}
          keyExtractor={(c) => c}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.listContent, { paddingBottom: listBottom }]}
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
              <AppText variant="headline" numberOfLines={2} style={{ flex: 1, minWidth: 0 }}>
                {item}
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          )}
          ListEmptyComponent={
            <AppText variant="caption" style={styles.empty}>
              {t('mahalleSec.emptyCity')}
            </AppText>
          }
        />
      ) : null}

      {step === 'district' ? (
        <FlatList
          style={styles.list}
          data={visibleDistricts}
          keyExtractor={(d) => d}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.listContent, { paddingBottom: listBottom }]}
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
              <AppText variant="headline" numberOfLines={2} style={{ flex: 1, minWidth: 0 }}>
                {item}
              </AppText>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          )}
          ListEmptyComponent={
            <AppText variant="caption" style={styles.empty}>
              {t('mahalleSec.emptyDistrict')}
            </AppText>
          }
        />
      ) : null}

      {step === 'mahalle' ? (
        <FlatList
          style={styles.list}
          data={visibleMahalle}
          keyExtractor={(n) => n.id}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={[styles.listContent, { paddingBottom: listBottom }]}
          renderItem={({ item }) => (
            <Pressable
              style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
              onPress={() => {
                // Doğrulama zorunlu değil — mahalleye hemen gir; doğrulama isteğe bağlı (banner / ayarlar)
                void finishWithMahalle(item, false);
              }}
              accessibilityRole="button"
              accessibilityLabel={`${item.name}, ${item.district}`}
            >
              <View style={styles.rowIcon}>
                <Ionicons name="location-outline" size={20} color={colors.offer} />
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="headline" numberOfLines={2}>{item.name}</AppText>
                <AppText variant="caption" style={{ marginTop: 4 }}>
                  {item.district} · ~{GEO.BASE_RADIUS_M / 1000} km
                </AppText>
              </View>
              <Ionicons name="chevron-forward" size={18} color={colors.mutedSoft} />
            </Pressable>
          )}
          ListEmptyComponent={
            <AppText variant="caption" style={styles.empty}>
              {t('mahalleSec.emptyMahalle')}
            </AppText>
          }
        />
      ) : null}
    </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, backgroundColor: colors.canvas },
  list: { flex: 1, minHeight: 0 },
  listContent: { paddingBottom: spacing.xl },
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
  backIcon: {
    alignSelf: 'flex-start',
    minWidth: touch.min,
    minHeight: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
    marginLeft: -8,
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
