import { router } from 'expo-router';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { NEIGHBORHOODS } from '../src/data/neighborhoods';
import { updateSession } from '../src/lib/session';
import { seedIfEmpty } from '../src/repository/listingsRepo';
import { colors, spacing } from '../src/theme';

export default function MahalleSecScreen() {
  async function choose(id: string) {
    await updateSession({ mahalleId: id });
    await seedIfEmpty(id);
    router.replace('/(tabs)');
  }

  return (
    <View style={styles.wrap}>
      <Text style={styles.lead}>
        Konum kapalı varsayılan. Mahalleni seç; ilanlar yalnız buraya düşer.
      </Text>
      {NEIGHBORHOODS.map((n) => (
        <Pressable key={n.id} style={styles.row} onPress={() => choose(n.id)}>
          <Text style={styles.name}>{n.name}</Text>
          <Text style={styles.city}>{n.city}</Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, backgroundColor: colors.soft },
  lead: { color: colors.muted, marginBottom: spacing.lg, lineHeight: 22 },
  row: {
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    marginBottom: spacing.sm,
  },
  name: { fontSize: 17, fontWeight: '700', color: colors.ink },
  city: { fontSize: 13, color: colors.muted, marginTop: 4 },
});
