import { router } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '../src/components/ui';
import { NEIGHBORHOODS } from '../src/data/neighborhoods';
import { updateSession } from '../src/lib/session';
import { seedIfEmpty } from '../src/repository/listingsRepo';
import { listNeighborhoods } from '../src/services/mobileApi';
import { colors, elevation, radii, spacing, touch } from '../src/theme';
import type { Neighborhood } from '../src/types';

export default function MahalleSecScreen() {
  const [neighborhoods, setNeighborhoods] = useState<Neighborhood[]>(NEIGHBORHOODS);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const list = await listNeighborhoods();
        if (alive && Array.isArray(list) && list.length > 0) setNeighborhoods(list);
      } catch {
        // fallback seed
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, []);

  async function choose(id: string) {
    await updateSession({ mahalleId: id });
    await seedIfEmpty(id);
    router.replace('/(tabs)');
  }

  return (
    <View style={styles.wrap}>
      <AppText variant="caption" style={styles.lead}>
        Mahalleni seç; ilanlar yalnız buraya düşer. API: localhost:8787/v1
      </AppText>
      {loading ? <ActivityIndicator color={colors.ink} style={{ marginTop: spacing.lg }} /> : null}
      {neighborhoods.map((n) => (
        <Pressable
          key={n.id}
          style={({ pressed }) => [styles.row, pressed && { opacity: 0.9 }]}
          onPress={() => choose(n.id)}
          accessibilityRole="button"
          accessibilityLabel={`${n.name}, ${n.city}`}
        >
          <AppText variant="headline">{n.name}</AppText>
          <AppText variant="caption" style={{ marginTop: 4 }}>
            {n.city}
          </AppText>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flex: 1, padding: spacing.lg, backgroundColor: colors.canvas },
  lead: { marginBottom: spacing.lg, lineHeight: 22 },
  row: {
    minHeight: touch.min + 8,
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    padding: spacing.md,
    marginBottom: spacing.sm,
    justifyContent: 'center',
    ...elevation.card,
  },
});
