import { Ionicons } from '@expo/vector-icons';
import { Image, Pressable, StyleSheet, View } from 'react-native';
import { statusLabel } from '../lib/status';
import { colors, elevation, radii, spacing } from '../theme';
import type { Listing } from '../types';
import { AppText } from './ui';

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
  favorite,
  onToggleFavorite,
}: {
  item: Listing;
  onPress?: () => void;
  favorite?: boolean;
  onToggleFavorite?: () => void;
}) {
  const isNeed = item.type === 'need';
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole={onPress ? 'button' : 'none'}
      accessibilityLabel={`${isNeed ? 'İhtiyaç' : 'Teklif'}: ${item.title}`}
      style={({ pressed }) => [styles.card, pressed && onPress && styles.pressed]}
    >
      <View
        style={[styles.bar, { backgroundColor: isNeed ? colors.need : colors.offer }]}
        importantForAccessibility="no"
      />
      <View style={styles.body}>
        <View style={styles.topRow}>
          <View
            style={[
              styles.badge,
              { backgroundColor: isNeed ? colors.needBg : colors.offerBg },
            ]}
          >
            <Ionicons
              name={isNeed ? 'hand-left-outline' : 'gift-outline'}
              size={12}
              color={isNeed ? colors.need : colors.offer}
              style={{ marginRight: 4 }}
            />
            <AppText
              variant="label"
              style={{
                color: isNeed ? colors.need : colors.offer,
                fontSize: 11,
                letterSpacing: 0.6,
              }}
            >
              {isNeed ? 'İhtiyaç' : 'Teklif'}
            </AppText>
          </View>
          <View style={styles.timeRow}>
            {onToggleFavorite ? (
              <Pressable
                onPress={onToggleFavorite}
                hitSlop={10}
                accessibilityRole="button"
                accessibilityLabel={favorite ? 'Favorilerden çıkar' : 'Favorilere ekle'}
                style={styles.favHit}
              >
                <Ionicons
                  name={favorite ? 'heart' : 'heart-outline'}
                  size={20}
                  color={favorite ? colors.need : colors.mutedSoft}
                />
              </Pressable>
            ) : null}
            <AppText variant="caption" style={{ color: colors.mutedSoft }}>
              {timeAgo(item.createdAt)}
            </AppText>
          </View>
        </View>
        <AppText variant="headline" style={{ marginBottom: 4 }}>
          {item.title}
        </AppText>
        {!!item.description && (
          <AppText variant="caption" numberOfLines={2} style={{ marginBottom: 6 }}>
            {item.description}
          </AppText>
        )}
        <View style={styles.meta}>
          <Ionicons name="person-outline" size={12} color={colors.mutedSoft} />
          <AppText variant="caption" style={{ color: colors.mutedSoft, marginLeft: 4 }}>
            {item.authorName} · {statusLabel(item.status)}
          </AppText>
        </View>
        {!!item.imageUri && (
          <Image
            source={{ uri: item.imageUri }}
            style={styles.thumb}
            accessibilityLabel="İlan fotoğrafı"
          />
        )}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'row',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    borderWidth: 1,
    borderColor: colors.line,
    overflow: 'hidden',
    marginBottom: spacing.sm,
    ...elevation.card,
  },
  pressed: { opacity: 0.92 },
  bar: { width: 4 },
  body: { flex: 1, padding: spacing.md },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 6,
  },
  badge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radii.sm,
  },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  favHit: { padding: 2 },
  meta: { flexDirection: 'row', alignItems: 'center' },
  thumb: {
    marginTop: 10,
    width: '100%',
    height: 140,
    borderRadius: radii.md,
    backgroundColor: colors.soft,
  },
});
