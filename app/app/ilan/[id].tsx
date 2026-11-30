import { Stack, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Image, ScrollView, StyleSheet, View } from 'react-native';
import { AppText, Surface } from '../../src/components/ui';
import { getListingById } from '../../src/repository/listingsRepo';
import { colors, radii, spacing } from '../../src/theme';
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
        <AppText variant="caption">İlan bulunamadı veya kaldırılmış.</AppText>
      </View>
    );
  }

  const isNeed = item.type === 'need';

  return (
    <>
      <Stack.Screen options={{ title: isNeed ? 'İhtiyaç' : 'Teklif' }} />
      <ScrollView contentContainerStyle={styles.wrap} style={{ backgroundColor: colors.canvas }}>
        <View
          style={[
            styles.badge,
            { backgroundColor: isNeed ? colors.needBg : colors.offerBg },
          ]}
        >
          <AppText
            variant="label"
            style={{ color: isNeed ? colors.need : colors.offer }}
          >
            {isNeed ? 'İhtiyaç' : 'Teklif'}
          </AppText>
        </View>
        <AppText variant="display" style={{ fontSize: 24, lineHeight: 30, marginBottom: 8 }}>
          {item.title}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: spacing.md }}>
          {item.authorName} · {item.status === 'open' ? 'Açık' : 'Tamamlandı'}
        </AppText>
        {!!item.description && (
          <AppText variant="body" style={{ marginBottom: spacing.md, fontSize: 16, lineHeight: 24 }}>
            {item.description}
          </AppText>
        )}
        {!!item.imageUri && (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.photo}
            accessibilityLabel="İlan fotoğrafı"
          />
        )}
        <Surface style={styles.tip}>
          <AppText variant="label" style={{ color: colors.muted, marginBottom: 4 }}>
            Güven ipucu
          </AppText>
          <AppText variant="caption">
            Tanımadığın komşuyla kalabalık yerde buluş. Numara kartta yok.
          </AppText>
        </Surface>
        <AppText variant="caption" style={styles.note}>
          Telefon numarası uygulamada gösterilmez. Yanıt için mahallede yüz yüze / kapı notu.
        </AppText>
      </ScrollView>
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
    marginBottom: 12,
  },
  photo: {
    width: '100%',
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.line,
    marginBottom: spacing.md,
  },
  tip: { marginBottom: spacing.md, ...{ shadowOpacity: 0, elevation: 0 } },
  note: { lineHeight: 18 },
});
