import { type Href, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, PrimaryButton, SecondaryButton, Surface } from '../src/components/ui';
import { t } from '../src/i18n';
import {
  getSession,
  needsKvkkConsent,
  nextOnboardingHref,
  updateSession,
} from '../src/lib/session';
import { colors, spacing } from '../src/theme';
import type { Session } from '../src/types';

export default function KvkkScreen() {
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<Session | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    void getSession().then(setSession);
  }, []);

  if (session && !needsKvkkConsent(session)) {
    return <Redirect href={nextOnboardingHref(session) as Href} />;
  }

  if (!session) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  async function onAccept() {
    setBusy(true);
    try {
      const next = await updateSession({ kvkkAcceptedAt: Date.now() });
      router.replace(nextOnboardingHref(next) as Href);
    } finally {
      setBusy(false);
    }
  }

  return (
    <ScrollView
      contentContainerStyle={[
        styles.wrap,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.lg },
      ]}
      style={{ flex: 1, backgroundColor: colors.canvas }}
    >
      <AppText variant="display" style={{ marginBottom: spacing.sm }}>
        {t('kvkk.title')}
      </AppText>
      <AppText variant="caption" style={styles.lead}>
        {t('kvkk.lead')}
      </AppText>

      <Surface style={styles.card}>
        <AppText variant="body" style={styles.bullet}>
          · {t('kvkk.bulletCollect')}
        </AppText>
        <AppText variant="body" style={styles.bullet}>
          · {t('kvkk.bulletPhone')}
        </AppText>
        <AppText variant="body" style={styles.bullet}>
          · {t('kvkk.bulletShare')}
        </AppText>
        <AppText variant="body" style={styles.bullet}>
          · {t('kvkk.bulletRights')}
        </AppText>
      </Surface>

      <Pressable
        onPress={() => router.push('/gizlilik' as Href)}
        accessibilityRole="link"
        accessibilityLabel={t('kvkk.openPolicy')}
        style={{ marginBottom: spacing.lg }}
      >
        <AppText variant="bodyStrong" style={{ color: colors.offer }}>
          {t('kvkk.openPolicy')}
        </AppText>
      </Pressable>

      <PrimaryButton
        label={busy ? t('kvkk.acceptBusy') : t('kvkk.accept')}
        onPress={onAccept}
        disabled={busy}
      />
      <View style={{ marginTop: 10 }}>
        <SecondaryButton label={t('kvkk.openPolicy')} onPress={() => router.push('/gizlilik' as Href)} />
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { paddingHorizontal: spacing.lg },
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: colors.canvas },
  lead: { marginBottom: spacing.lg, lineHeight: 22, color: colors.mutedSoft },
  card: { marginBottom: spacing.md, gap: 10 },
  bullet: { fontSize: 15, lineHeight: 22 },
});
