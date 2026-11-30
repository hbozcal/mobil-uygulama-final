import { Redirect, router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAppBootstrap } from '../src/hooks/useAppBootstrap';
import { colors, spacing } from '../src/theme';

export default function SplashGate() {
  const { ready, session, error } = useAppBootstrap();

  if (error) {
    return (
      <View style={styles.center}>
        <Text style={styles.title}>Başlatma hatası</Text>
        <Text style={styles.sub}>{error}</Text>
      </View>
    );
  }

  if (!ready || !session) {
    return (
      <View style={styles.center}>
        <View style={styles.mark}><Text style={styles.k}>K</Text></View>
        <Text style={styles.title}>KomşuKapısı</Text>
        <ActivityIndicator color={colors.ink} style={{ marginTop: 20 }} />
      </View>
    );
  }

  if (!session.mahalleId) {
    return <Redirect href="/mahalle-sec" />;
  }

  return (
    <View style={styles.center}>
      <View style={styles.mark}><Text style={styles.k}>K</Text></View>
      <Text style={styles.title}>KomşuKapısı</Text>
      <Text style={styles.sub}>Mahallede ihtiyaç ve teklif,{'\n'}WhatsApp’ta kaybolmadan.</Text>
      <Pressable style={styles.btn} onPress={() => router.replace('/(tabs)')}>
        <Text style={styles.btnText}>Mahalleye gir</Text>
      </Pressable>
      <Text style={styles.hint}>Demo oturum · yerel sqlite + taslak entegre</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    backgroundColor: colors.soft,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  mark: {
    width: 72,
    height: 72,
    borderWidth: 3,
    borderColor: colors.ink,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  k: { fontSize: 32, fontWeight: '700', color: colors.ink },
  title: { fontSize: 30, fontWeight: '700', color: colors.ink, marginBottom: 8 },
  sub: { fontSize: 15, color: colors.muted, textAlign: 'center', lineHeight: 22 },
  btn: {
    marginTop: 28,
    backgroundColor: colors.ink,
    paddingHorizontal: 28,
    paddingVertical: 14,
    borderRadius: 10,
  },
  btnText: { color: colors.white, fontWeight: '700', fontSize: 16 },
  hint: { marginTop: 16, fontSize: 12, color: colors.muted },
});
