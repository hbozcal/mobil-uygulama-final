import { Redirect, router } from 'expo-router';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PrimaryButton, Surface } from '../src/components/ui';
import { useAppBootstrap } from '../src/hooks/useAppBootstrap';
import { colors, radii, spacing, touch } from '../src/theme';

const FEATURES = [
  { title: 'Tür renkleri sabit', body: 'İhtiyaç turuncu · Teklif yeşil' },
  { title: 'Numara gizli', body: 'İlan formunda telefon yok' },
  { title: '3 sekme', body: 'Mahalle · İlan ver · İlanlarım' },
] as const;

export default function SplashGate() {
  const { ready, session, error } = useAppBootstrap();
  const insets = useSafeAreaInsets();

  if (error) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <AppText variant="title">Başlatma hatası</AppText>
        <AppText variant="caption" style={{ marginTop: 8, textAlign: 'center' }}>
          {error}
        </AppText>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={styles.center}>
        <View style={styles.mark} accessibilityLabel="KomşuKapısı">
          <AppText style={styles.k}>K</AppText>
        </View>
        <AppText variant="display">KomşuKapısı</AppText>
        <ActivityIndicator color={colors.ink} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (!session.mahalleId) {
    return <Redirect href="/mahalle-sec" />;
  }

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.hero}>
        <View style={styles.mark} accessibilityRole="image" accessibilityLabel="KomşuKapısı logo">
          <AppText style={styles.k}>K</AppText>
        </View>
        <AppText variant="display" style={{ marginTop: spacing.md }}>
          KomşuKapısı
        </AppText>
        <AppText variant="caption" style={styles.tagline}>
          Mahallede ihtiyaç ve teklif,{'\n'}WhatsApp’ta kaybolmadan.
        </AppText>
      </View>

      <View style={styles.features}>
        {FEATURES.map((f) => (
          <Surface key={f.title} style={styles.featureCard}>
            <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
              {f.title}
            </AppText>
            <AppText variant="caption" style={{ marginTop: 2, color: colors.mutedSoft }}>
              {f.body}
            </AppText>
          </Surface>
        ))}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label="Mahalleye gir"
          accessibilityHint="Mahalle ana ekranına gider"
          onPress={() => router.replace('/(tabs)')}
        />
        <AppText variant="caption" style={styles.hint}>
          Yeşiltepe · varsayılan mahalle
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: colors.canvas,
    paddingHorizontal: spacing.lg,
    justifyContent: 'space-between',
  },
  center: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  hero: { alignItems: 'center' },
  mark: {
    width: 80,
    height: 80,
    borderWidth: 3,
    borderColor: colors.ink,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  k: {
    fontFamily: 'Inter_700Bold',
    fontSize: 36,
    color: colors.ink,
    lineHeight: 40,
  },
  tagline: {
    marginTop: spacing.sm,
    textAlign: 'center',
    fontSize: 14,
    lineHeight: 20,
    color: colors.mutedSoft,
  },
  features: { gap: spacing.sm },
  featureCard: {
    minHeight: touch.min,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radii.sm,
    ...{ shadowOpacity: 0, elevation: 0 },
  },
  footer: { gap: spacing.sm },
  hint: { textAlign: 'center', color: colors.mutedSoft, fontSize: 11 },
});
