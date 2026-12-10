import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { formatRelativeTimeTr } from '../lib/relativeTime';
import { statusLabel } from '../lib/status';
import { colors, elevation, radii, spacing, touch } from '../theme';
import type { Listing } from '../types';
import { AppText } from './ui';

export const ListingCard = memo(function ListingCard({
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
  // Web: nested <button> yasak — kart View, tıklama alanı ayrı Pressable; favori kardeş
  return (
    <View style={styles.card}>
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
                hitSlop={8}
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
            <AppText
              variant="caption"
              style={{ color: colors.mutedSoft }}
              accessibilityLabel={formatRelativeTimeTr(item.createdAt)}
            >
              {formatRelativeTimeTr(item.createdAt)}
            </AppText>
          </View>
        </View>
        <Pressable
          onPress={onPress}
          disabled={!onPress}
          accessibilityRole={onPress ? 'button' : 'none'}
          accessibilityLabel={`${isNeed ? 'İhtiyaç' : 'Teklif'}: ${item.title}`}
          style={({ pressed }) => [pressed && onPress && styles.pressed]}
        >
          <AppText variant="headline" style={{ marginBottom: 4 }} numberOfLines={2}>
            {item.title}
          </AppText>
          {!!item.description && (
            <AppText variant="caption" numberOfLines={2} style={{ marginBottom: 6 }}>
              {item.description}
            </AppText>
          )}
          <View style={styles.meta}>
            <Ionicons name="person-outline" size={12} color={colors.mutedSoft} />
            <AppText variant="caption" style={{ color: colors.mutedSoft, marginLeft: 4, flex: 1 }}>
              {item.authorName}
            </AppText>
            <View
              style={[
                styles.statusPill,
                item.status === 'open' && styles.statusOpen,
                item.status === 'responded' && styles.statusResponded,
                item.status === 'completed' && styles.statusDone,
              ]}
            >
              <AppText
                variant="caption"
                style={{
                  fontSize: 11,
                  fontFamily: 'Inter_600SemiBold',
                  color:
                    item.status === 'completed'
                      ? colors.muted
                      : item.status === 'responded'
                        ? colors.offer
                        : colors.need,
                }}
                numberOfLines={1}
              >
                {statusLabel(item.status)}
              </AppText>
            </View>
          </View>
          {!!item.imageUri && (
            <Image
              source={{ uri: item.imageUri }}
              style={styles.thumb}
              contentFit="cover"
              transition={200}
              recyclingKey={item.id}
              accessibilityLabel="İlan fotoğrafı"
            />
          )}
        </Pressable>
      </View>
    </View>
  );
});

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
  favHit: {
    minWidth: touch.min,
    minHeight: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  meta: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  statusPill: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radii.sm,
    backgroundColor: colors.soft,
  },
  statusOpen: { backgroundColor: colors.needBg },
  statusResponded: { backgroundColor: colors.offerBg },
  statusDone: { backgroundColor: colors.soft },
  thumb: {
    marginTop: 10,
    width: '100%',
    height: 140,
    borderRadius: radii.md,
    backgroundColor: colors.soft,
  },
});
