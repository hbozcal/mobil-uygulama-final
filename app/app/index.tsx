import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PrimaryButton, Surface } from '../src/components/ui';
import { useAppBootstrap } from '../src/hooks/useAppBootstrap';
import { t } from '../src/i18n';
import { nextOnboardingHref } from '../src/lib/session';
import { colors, fonts, radii, spacing, touch } from '../src/theme';

const FEATURE_KEYS = [
  {
    icon: 'color-palette-outline' as const,
    titleKey: 'welcome.featureTypeTitle',
    bodyKey: 'welcome.featureTypeBody',
  },
  {
    icon: 'shield-checkmark-outline' as const,
    titleKey: 'welcome.featurePhoneTitle',
    bodyKey: 'welcome.featurePhoneBody',
  },
  {
    icon: 'people-outline' as const,
    titleKey: 'welcome.featureMahalleTitle',
    bodyKey: 'welcome.featureMahalleBody',
  },
] as const;

export default function SplashGate() {
  const { ready, session, error } = useAppBootstrap();
  const insets = useSafeAreaInsets();

  if (error) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <AppText variant="title">{t('welcome.bootError')}</AppText>
        <AppText variant="caption" style={{ marginTop: 8, textAlign: 'center' }}>
          {error}
        </AppText>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={styles.center}>
        <View style={styles.mark} accessibilityLabel={t('common.appName')}>
          <AppText style={styles.k}>K</AppText>
        </View>
        <AppText variant="display">{t('common.appName')}</AppText>
        <ActivityIndicator color={colors.ink} style={{ marginTop: 20 }} />
      </View>
    );
  }

  const next = nextOnboardingHref(session);
  if (next !== '/(tabs)') {
    return <Redirect href={next as Href} />;
  }

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      contentContainerStyle={[
        styles.screen,
        { paddingTop: insets.top + spacing.xxl, paddingBottom: insets.bottom + spacing.lg },
      ]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.hero}>
        <View
          style={styles.mark}
          accessibilityRole="image"
          accessibilityLabel={t('welcome.logoA11y')}
        >
          <AppText style={styles.k}>K</AppText>
        </View>
        <AppText variant="display" style={{ marginTop: spacing.md }}>
          {t('common.appName')}
        </AppText>
        <AppText variant="caption" style={styles.tagline}>
          {t('welcome.tagline')}
        </AppText>
      </View>

      <View style={styles.features}>
        {FEATURE_KEYS.map((f) => (
          <Surface key={f.titleKey} style={styles.featureCard}>
            <Ionicons name={f.icon} size={20} color={colors.offer} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
                {t(f.titleKey)}
              </AppText>
              <AppText variant="caption" style={{ marginTop: 2, color: colors.mutedSoft }}>
                {t(f.bodyKey)}
              </AppText>
            </View>
          </Surface>
        ))}
      </View>

      <View style={styles.footer}>
        <PrimaryButton
          label={t('welcome.enter')}
          accessibilityHint={t('welcome.enterHint')}
          onPress={() => router.replace('/(tabs)')}
        />
        <AppText variant="caption" style={styles.hint}>
          {t('welcome.shareHint')}
        </AppText>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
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
    borderRadius: radii.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  k: {
    fontFamily: fonts.bold,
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
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radii.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    shadowOpacity: 0,
    elevation: 0,
  },
  footer: { gap: spacing.sm },
  hint: { textAlign: 'center', color: colors.mutedSoft, fontSize: 11 },
});
