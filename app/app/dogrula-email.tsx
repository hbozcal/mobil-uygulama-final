import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Field, PrimaryButton, Surface } from '../src/components/ui';
import {
  DEMO_OTP,
  isValidEmail,
  otpMatches,
} from '../src/lib/contactPrivacy';
import {
  getSession,
  needsDisplayNameSetup,
  needsEmailVerification,
  nextOnboardingHref,
  updateSession,
} from '../src/lib/session';
import { colors, spacing } from '../src/theme';
import type { Session } from '../src/types';

export default function DogrulaEmailScreen() {
  const insets = useSafeAreaInsets();
  const [session, setSession] = useState<Session | null>(null);
  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const s = await getSession();
      setSession(s);
      if (s.email) setEmail(s.email);
    })();
  }, []);

  if (session && needsDisplayNameSetup(session)) {
    return <Redirect href={'/profil-ad' as Href} />;
  }

  if (session && !needsEmailVerification(session)) {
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
    if (!isValidEmail(email)) {
      setError('Geçerli bir e-posta yaz.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      await updateSession({ email: email.trim().toLowerCase() });
      setSent(true);
      // Ders prototipi: gerçek SMTP yok; kod sabit DEMO_OTP
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!otpMatches(otp)) {
      setError(`Kod hatalı. Prototip kodu: ${DEMO_OTP}`);
      return;
    }
    setError(null);
    setBusy(true);
    try {
      const next = await updateSession({
        email: email.trim().toLowerCase(),
        emailVerified: true,
      });
      router.replace(nextOnboardingHref(next) as Href);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View
      style={[
        styles.screen,
        { paddingTop: insets.top + spacing.lg, paddingBottom: insets.bottom + spacing.lg },
      ]}
    >
      <View style={styles.hero}>
        <View style={styles.iconWrap}>
          <Ionicons name="mail-outline" size={36} color={colors.offer} />
        </View>
        <AppText variant="title" style={{ marginTop: spacing.md, textAlign: 'center' }}>
          E-posta doğrula
        </AppText>
        <AppText variant="caption" style={styles.lead}>
          Hesabını güvene almak için e-posta zorunlu. E-posta ilanlarda ve mesajlarda
          komşulara gösterilmez.
        </AppText>
      </View>

      <Surface style={styles.form}>
        <Field
          label="E-posta"
          value={email}
          onChangeText={setEmail}
          placeholder="ornek@posta.com"
          autoCapitalize="none"
          keyboardType="email-address"
          editable={!sent}
        />
        {sent ? (
          <Field
            label="Doğrulama kodu"
            value={otp}
            onChangeText={setOtp}
            placeholder="6 haneli kod"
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
            Prototip: gelen kutusu simülasyonu. Kod: {DEMO_OTP}
          </AppText>
        ) : null}
        <PrimaryButton
          label={
            busy ? '…' : sent ? 'Doğrula ve devam et' : 'Kod gönder'
          }
          onPress={sent ? verify : sendCode}
          disabled={busy}
        />
      </Surface>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, paddingHorizontal: spacing.lg, backgroundColor: colors.canvas },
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
  lead: { marginTop: 8, textAlign: 'center', lineHeight: 20, paddingHorizontal: 8 },
  form: { shadowOpacity: 0, elevation: 0 },
  err: { color: colors.danger, marginBottom: 8 },
});
