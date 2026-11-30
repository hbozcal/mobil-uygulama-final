import { Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing } from '../theme';
import type { Listing } from '../types';

function timeAgo(ts: number) {
  const m = Math.max(1, Math.round((Date.now() - ts) / 60000));
  if (m < 60) return `${m} dk`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h} sa`;
  return `${Math.round(h / 24)} g`;
}

export function ListingCard({
  item,
  onPress,
}: {
  item: Listing;
  onPress?: () => void;
}) {
  const isNeed = item.type === 'need';
  return (
    <Pressable onPress={onPress} style={styles.card}>
      <View style={[styles.bar, { backgroundColor: isNeed ? colors.need : colors.offer }]} />
      <View style={styles.body}>
        <View
          style={[
            styles.badge,
            { backgroundColor: isNeed ? colors.needBg : colors.offerBg },
          ]}
        >
          <Text style={{ color: isNeed ? colors.need : colors.offer, fontWeight: '700', fontSize: 11 }}>
            {isNeed ? 'İHTİYAÇ' : 'TEKLİF'}
          </Text>
        </View>
        <Text style={styles.title}>{item.title}</Text>
        {!!item.description && <Text style={styles.desc} numberOfLines={2}>{item.description}</Text>}
        <Text style={styles.meta}>
          {item.authorName} · {timeAgo(item.createdAt)} · {item.status === 'open' ? 'Açık' : 'Kapalı'}
        </Text>
        {!!item.imageUri && (
          <Image source={{ uri: item.imageUri }} style={styles.thumb} />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  bar: { width: 6 },
  body: { flex: 1, padding: spacing.md },
  badge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 4,
    marginBottom: 6,
  },
  title: { fontSize: 16, fontWeight: '700', color: colors.ink, marginBottom: 4 },
  desc: { fontSize: 13, color: colors.muted, marginBottom: 6 },
  meta: { fontSize: 12, color: colors.muted },
  thumb: {
    marginTop: 10,
    width: '100%',
    height: 140,
    borderRadius: 8,
    backgroundColor: colors.soft,
  },
});
