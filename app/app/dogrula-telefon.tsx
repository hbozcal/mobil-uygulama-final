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
  getDemoOtpHint,
  normalizeTrPhone,
  otpMatches,
} from '../src/lib/contactPrivacy';
import {
  getSession,
  needsEmailVerification,
  needsPhoneVerification,
  nextOnboardingHref,
  updateSession,
} from '../src/lib/session';
import { useFormKeyboard } from '../src/lib/useFormKeyboard';
import { colors, spacing } from '../src/theme';
import type { Session } from '../src/types';

export default function DogrulaTelefonScreen() {
  const insets = useSafeAreaInsets();
  const kb = useFormKeyboard({ header: false });
  const [session, setSession] = useState<Session | null>(null);
  const [phone, setPhone] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setSession(s);
    })();
  }, []);

  if (session && needsEmailVerification(session)) {
    return <Redirect href={'/dogrula-email' as Href} />;
  }

  if (session && !needsPhoneVerification(session)) {
    return <Redirect href={nextOnboardingHref(session) as Href} />;
  }

  if (!session) {
    return (
      <View style={[styles.center, { paddingTop: insets.top }]}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  async function sendCode() {
    const normalized = normalizeTrPhone(phone);
    if (!normalized) {
      setError(t('authPhone.errorInvalid'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!otpMatches(otp)) {
      const hint = getDemoOtpHint();
      setError(
        hint
          ? t('authPhone.errorOtpDev', { code: hint })
          : t('authPhone.errorOtp'),
      );
      return;
    }
    const normalized = normalizeTrPhone(phone);
    if (!normalized) {
      setError(t('authPhone.errorCheck'));
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const next = await updateSession({ phoneVerified: true });
      router.replace(nextOnboardingHref(next) as Href);
    } finally {
      setBusy(false);
    }
  }

  const demoHint = getDemoOtpHint();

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
            <Ionicons name="call-outline" size={36} color={colors.offer} />
          </View>
          <AppText variant="title" style={{ marginTop: spacing.md, textAlign: 'center' }}>
            {t('authPhone.title')}
          </AppText>
          <AppText variant="caption" style={styles.lead}>
            {t('authPhone.leadBefore')}
            <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
              {t('authPhone.leadStrong')}
            </AppText>
            {t('authPhone.leadAfter')}
          </AppText>
        </View>

        <Surface style={styles.form}>
          <Field
            label={t('authPhone.label')}
            value={phone}
            onChangeText={setPhone}
            placeholder={t('authPhone.placeholder')}
            keyboardType="phone-pad"
            editable={!sent}
          />
          {sent ? (
            <Field
              label={t('authPhone.codeLabel')}
              value={otp}
              onChangeText={setOtp}
              placeholder={t('authPhone.codePlaceholder')}
              keyboardType="number-pad"
              maxLength={6}
            />
          ) : null}
          {error ? (
            <AppText variant="caption" style={styles.err}>
              {error}
            </AppText>
          ) : null}
          {sent ? (
            <AppText variant="caption" style={{ marginBottom: 8, lineHeight: 18 }}>
              {demoHint
                ? t('authPhone.hintDev', { code: demoHint })
                : t('authPhone.hintProd')}
            </AppText>
          ) : null}
          <PrimaryButton
            label={
              busy
                ? t('common.busy')
                : sent
                  ? t('authPhone.verify')
                  : t('authPhone.send')
            }
            onPress={sent ? verify : sendCode}
            disabled={busy}
          />
        </Surface>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flexGrow: 1, paddingHorizontal: spacing.lg, backgroundColor: colors.canvas },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.canvas },
  hero: { alignItems: 'center', marginBottom: spacing.lg },
  iconWrap: {
    width: 64,
    height: 64,
    borderRadius: 16,
    backgroundColor: colors.offerBg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  lead: { marginTop: 8, textAlign: 'center', lineHeight: 20, paddingHorizontal: 4 },
  form: { shadowOpacity: 0, elevation: 0 },
  err: { color: colors.danger, marginBottom: 8 },
});
