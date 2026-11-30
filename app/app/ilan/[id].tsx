import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, Text, View } from 'react-native';
import { getListingById } from '../../src/repository/listingsRepo';
import { colors, spacing } from '../../src/theme';
import type { Listing } from '../../src/types';

export default function IlanDetayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<Listing | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    (async () => {
      if (!id) {
        setLoading(false);
        return;
      }
      const row = await getListingById(id);
      if (!alive) return;
      setItem(row);
      setLoading(false);
    })();
    return () => {
      alive = false;
    };
  }, [id]);

  if (loading) {
    return (
      <View style={styles.center}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  if (!item) {
    return (
      <View style={styles.center}>
        <Text style={styles.missing}>İlan bulunamadı veya kaldırılmış.</Text>
      </View>
    );
  }

  const isNeed = item.type === 'need';

  return (
    <>
      <Stack.Screen options={{ title: isNeed ? 'İhtiyaç' : 'Teklif' }} />
      <ScrollView contentContainerStyle={styles.wrap}>
        <View
          style={[
            styles.badge,
            { backgroundColor: isNeed ? colors.needBg : colors.offerBg },
          ]}
        >
          <Text style={{ color: isNeed ? colors.need : colors.offer, fontWeight: '700' }}>
            {isNeed ? 'İHTİYAÇ' : 'TEKLİF'}
          </Text>
        </View>
        <Text style={styles.title}>{item.title}</Text>
        <Text style={styles.meta}>
          {item.authorName} · {item.status === 'open' ? 'Açık' : 'Tamamlandı'}
        </Text>
        {!!item.description && <Text style={styles.body}>{item.description}</Text>}
        {!!item.imageUri && <Image source={{ uri: item.imageUri }} style={styles.photo} />}
        <Text style={styles.note}>
          Telefon numarası uygulamada gösterilmez. Yanıt için mahallede yüz yüze / kapı notu.
        </Text>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: colors.soft },
  missing: { color: colors.muted },
  wrap: { padding: spacing.lg, backgroundColor: colors.soft },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginBottom: 12,
  },
  title: { fontSize: 24, fontWeight: '700', color: colors.ink, marginBottom: 8 },
  meta: { fontSize: 13, color: colors.muted, marginBottom: 16 },
  body: { fontSize: 16, lineHeight: 24, color: colors.ink, marginBottom: 16 },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: colors.line,
    marginBottom: 16,
  },
  note: { fontSize: 12, color: colors.muted, lineHeight: 18 },
});
