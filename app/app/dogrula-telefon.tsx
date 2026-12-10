import { Ionicons } from '@expo/vector-icons';
import { type Href, Redirect, router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AppText, Field, PrimaryButton, Surface } from '../src/components/ui';
import {
  DEMO_OTP,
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
import { colors, spacing } from '../src/theme';
import type { Session } from '../src/types';

export default function DogrulaTelefonScreen() {
  const insets = useSafeAreaInsets();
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
      setError('Geçerli bir cep numarası yaz (05xx…).');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      // Numara disk/SQLite’a yazılmaz — yalnız bileşen state’inde OTP süresi kadar
      setSent(true);
    } finally {
      setBusy(false);
    }
  }

  async function verify() {
    if (!otpMatches(otp)) {
      setError(`Kod hatalı. Prototip SMS kodu: ${DEMO_OTP}`);
      return;
    }
    const normalized = normalizeTrPhone(phone);
    if (!normalized) {
      setError('Numarayı kontrol et.');
      return;
    }
    setError(null);
    setBusy(true);
    try {
      // Yalnızca doğrulandı bayrağı; düz metin numara kalıcı depolanmaz
      const next = await updateSession({ phoneVerified: true });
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
          <Ionicons name="call-outline" size={36} color={colors.offer} />
        </View>
        <AppText variant="title" style={{ marginTop: spacing.md, textAlign: 'center' }}>
          Telefon doğrula
        </AppText>
        <AppText variant="caption" style={styles.lead}>
          Numara yalnızca doğrulama içindir. Mesajlaşmada ve ilanlarda{' '}
          <AppText variant="bodyStrong" style={{ fontSize: 13 }}>
            kimse kimsenin numarasını göremez
          </AppText>
          . Yanıtlarda numara yazarsan otomatik gizlenir.
        </AppText>
      </View>

      <Surface style={styles.form}>
        <Field
          label="Cep telefonu (gizli)"
          value={phone}
          onChangeText={setPhone}
          placeholder="05xx xxx xx xx"
          keyboardType="phone-pad"
          editable={!sent}
        />
        {sent ? (
          <Field
            label="SMS kodu"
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
            Prototip SMS: kod {DEMO_OTP}. Numaran ekranda ve mesajlarda paylaşılmaz.
          </AppText>
        ) : null}
        <PrimaryButton
          label={busy ? '…' : sent ? 'Doğrula ve devam et' : 'SMS kodu gönder'}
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
  lead: { marginTop: 8, textAlign: 'center', lineHeight: 20, paddingHorizontal: 4 },
  form: { shadowOpacity: 0, elevation: 0 },
  err: { color: colors.danger, marginBottom: 8 },
});
