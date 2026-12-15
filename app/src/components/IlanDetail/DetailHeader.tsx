import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { formatRelativeTimeTr } from '../../lib/relativeTime';
import { useUiToastStore } from '../../store/uiToastStore';
import { colors, radii, spacing } from '../../theme';
import type { Listing } from '../../types';
import { StatusStepper } from '../StatusStepper';
import { AppText } from '../ui';

type DetailHeaderActionsProps = {
  favorited: boolean;
  onShare: () => void;
  onToggleFavorite: () => void;
  onMore: () => void;
};

export function DetailHeaderActions({
  favorited,
  onShare,
  onToggleFavorite,
  onMore,
}: DetailHeaderActionsProps) {
  return (
    <View style={styles.headerActions}>
      <Pressable
        onPress={onShare}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('listingDetail.shareA11y')}
        style={styles.headerHit}
      >
        <Ionicons name="share-outline" size={22} color={colors.ink} />
      </Pressable>
      <Pressable
        onPress={onToggleFavorite}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={
          favorited ? t('listingDetail.favoriteRemoveA11y') : t('listingDetail.favoriteAddA11y')
        }
        style={styles.headerHit}
      >
        <Ionicons
          name={favorited ? 'heart' : 'heart-outline'}
          size={22}
          color={favorited ? colors.need : colors.ink}
        />
      </Pressable>
      <Pressable
        onPress={onMore}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('listingDetail.moreA11y')}
        style={styles.headerHit}
      >
        <Ionicons name="ellipsis-vertical" size={20} color={colors.ink} />
      </Pressable>
    </View>
  );
}

export function DetailHeader({ listing }: { listing: Listing }) {
  const toastMessage = useUiToastStore((s) => s.message);
  const clearToast = useUiToastStore((s) => s.clear);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => clearToast(), 4000);
    return () => clearTimeout(timer);
  }, [toastMessage, clearToast]);

  const isNeed = listing.type === 'need';

  return (
  <>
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
      <AppText variant="label" style={{ color: isNeed ? colors.need : colors.offer }}>
        {isNeed ? t('listingDetail.typeNeed') : t('listingDetail.typeOffer')}
      </AppText>
    </View>
    <AppText variant="display" style={{ fontSize: 24, lineHeight: 30, marginBottom: 8 }}>
      {listing.title}
    </AppText>
    <AppText variant="caption" style={{ marginBottom: spacing.sm }}>
      {listing.authorName} · {formatRelativeTimeTr(listing.createdAt)}
    </AppText>
    <StatusStepper status={listing.status} />
    {toastMessage ? (
      <View style={styles.toastBanner} accessibilityRole="alert">
        <AppText variant="bodyStrong" style={{ color: colors.offer, fontSize: 13 }}>
          {toastMessage}
        </AppText>
      </View>
    ) : null}
  </>
  );
}

const styles = StyleSheet.create({
  headerActions: { flexDirection: 'row', alignItems: 'center', marginRight: 4 },
  headerHit: { paddingHorizontal: 6, paddingVertical: 4 },
  badge: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: radii.sm,
    marginBottom: 12,
  },
  toastBanner: {
    backgroundColor: colors.offerBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
});