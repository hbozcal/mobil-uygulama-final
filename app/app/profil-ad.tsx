import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Field, PrimaryButton, Surface } from '../src/components/ui';
import { t } from '../src/i18n';
import {
  getSession,
  isPlaceholderDisplayName,
  needsDisplayNameSetup,
  nextOnboardingHref,
  updateSession,
} from '../src/lib/session';
import { useFormKeyboard } from '../src/lib/useFormKeyboard';
import { colors, radii, spacing } from '../src/theme';
import type { Session } from '../src/types';

export default function ProfilAdScreen() {
  const insets = useSafeAreaInsets();
  const kb = useFormKeyboard({ header: false });
  const [session, setSession] = useState<Session | null>(null);
  const [name, setName] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setSession(s);
      if (s.displayName && !isPlaceholderDisplayName(s.displayName)) {
        setName(s.displayName);
      }
    })();
  }, []);

  if (session && !needsDisplayNameSetup(session)) {
    return <Redirect href={nextOnboardingHref(session) as Href} />;
  }

  if (!session) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  async function onSave() {
    const trimmed = name.trim();
    if (trimmed.length < 2) {
      setError(t('profilAd.errorShort'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const next = await updateSession({
        displayName: trimmed,
        displayNameSet: true,
      });
      router.replace(nextOnboardingHref(next) as Href);
    } finally {
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: colors.canvas }}
      behavior={kb.behavior}
      keyboardVerticalOffset={kb.keyboardVerticalOffset}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={[
          styles.screen,
          {
            paddingTop: insets.top + spacing.lg,
            paddingBottom: insets.bottom + spacing.lg + kb.androidInset,
          },
        ]}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <View style={styles.hero}>
          <View style={styles.iconWrap}>
            <Ionicons name="person-circle-outline" size={40} color={colors.offer} />
          </View>
          <AppText variant="title" style={{ marginTop: spacing.md, textAlign: 'center' }}>
            {t('profilAd.title')}
          </AppText>
          <AppText variant="caption" style={styles.lead}>
            {t('profilAd.lead')}
          </AppText>
        </View>

        <Surface style={styles.form}>
          <Field
            label={t('profilAd.label')}
            value={name}
            onChangeText={setName}
            placeholder={t('profilAd.placeholder')}
            autoCapitalize="words"
            maxLength={32}
          />
          {error ? (
            <AppText variant="caption" style={styles.err}>
              {error}
            </AppText>
          ) : null}
          <PrimaryButton
            label={busy ? t('profilAd.saving') : t('profilAd.continue')}
            onPress={onSave}
            disabled={busy}
          />
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flexGrow: 1,
    backgroundColor: colors.canvas,
    paddingHorizontal: spacing.lg,
    justifyContent: 'center',
  },
  center: {
    flex: 1,
    backgroundColor: colors.canvas,
    alignItems: 'center',
    justifyContent: 'center',
  },
  hero: { alignItems: 'center', marginBottom: spacing.xl },
  iconWrap: {
    width: 72,
    height: 72,
    borderRadius: radii.lg,
    backgroundColor: colors.offerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lead: { marginTop: spacing.sm, textAlign: 'center', lineHeight: 20 },
  form: { gap: spacing.sm },
  err: { color: colors.danger, marginBottom: spacing.sm },
});
