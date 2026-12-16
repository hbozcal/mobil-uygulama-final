import { Ionicons } from '@expo/vector-icons';
import { type Href, router } from 'expo-router';
import { type ReactNode, useCallback } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  StyleSheet,
  View,
} from 'react-native';
import type { MahalleFilter } from '../../hooks/useMahalleFilters';
import { t } from '../../i18n';
import { colors, spacing, touch } from '../../theme';
import type { Listing } from '../../types';
import { ListingCard } from '../ListingCard';
import { ListingCardSkeleton } from '../ListingCardSkeleton';
import { AppText } from '../ui';

const LIST_PERF = {
  initialNumToRender: 6,
  maxToRenderPerBatch: 8,
  windowSize: 7,
  updateCellsBatchingPeriod: 50,
  removeClippedSubviews: Platform.OS !== 'web',
} as const;

export function ListingList({
  items,
  filter,
  favoriteIds,
  cacheEmpty,
  favoriteCount,
  initialLoading,
  loadingFeed,
  serverFeed,
  refreshing,
  canLoadMore,
  loadingMore,
  onRefresh,
  onLoadMore,
  onToggleFavorite,
  listHeader,
}: {
  items: Listing[];
  filter: MahalleFilter;
  favoriteIds: Set<string>;
  cacheEmpty: boolean;
  favoriteCount: number;
  initialLoading: boolean;
  loadingFeed: boolean;
  serverFeed: boolean;
  refreshing: boolean;
  canLoadMore: boolean;
  loadingMore: boolean;
  onRefresh: () => Promise<void>;
  onLoadMore: () => void;
  onToggleFavorite: (id: string) => Promise<void>;
  /** Filtre çubuğu vb. — FlatList ile birlikte kayar */
  listHeader?: ReactNode;
}) {
  const renderItem = useCallback(
    ({ item }: { item: Listing }) => (
      <ListingCard
        item={item}
        favorite={favoriteIds.has(item.id)}
        onToggleFavorite={() => {
          void onToggleFavorite(item.id);
        }}
        onPress={() => router.push(`/ilan/${item.id}` as Href)}
      />
    ),
    [favoriteIds, onToggleFavorite],
  );

  return (
    <FlatList
      style={styles.list}
      data={items}
      keyExtractor={(i) => i.id}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="on-drag"
      contentContainerStyle={{ padding: spacing.md, paddingBottom: 40, paddingTop: 0, flexGrow: 1 }}
      ListHeaderComponent={listHeader ? <>{listHeader}</> : undefined}
      initialNumToRender={LIST_PERF.initialNumToRender}
      maxToRenderPerBatch={LIST_PERF.maxToRenderPerBatch}
      windowSize={LIST_PERF.windowSize}
      updateCellsBatchingPeriod={LIST_PERF.updateCellsBatchingPeriod}
      removeClippedSubviews={LIST_PERF.removeClippedSubviews}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          tintColor={colors.ink}
          colors={[colors.ink]}
          onRefresh={() => {
            void onRefresh();
          }}
        />
      }
      onEndReached={onLoadMore}
      onEndReachedThreshold={0.35}
      ListFooterComponent={
        canLoadMore ? (
          <Pressable
            onPress={onLoadMore}
            style={styles.loadMore}
            accessibilityRole="button"
            accessibilityLabel={t('mahalleHome.loadMoreA11y')}
            disabled={loadingMore}
          >
            {loadingMore ? (
              <ActivityIndicator color={colors.ink} />
            ) : (
              <AppText variant="bodyStrong" style={{ color: colors.ink }}>
                {t('mahalleHome.loadMore')}
              </AppText>
            )}
          </Pressable>
        ) : undefined
      }
      ListEmptyComponent={
        initialLoading || (loadingFeed && serverFeed && filter !== 'favorites') ? (
          <View>
            <ListingCardSkeleton />
            <ListingCardSkeleton withImage />
            <ListingCardSkeleton />
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Ionicons
              name={filter === 'favorites' ? 'heart-outline' : 'leaf-outline'}
              size={36}
              color={colors.mutedSoft}
            />
            <AppText variant="caption" style={styles.empty}>
              {filter === 'favorites'
                ? favoriteCount === 0
                  ? t('mahalleHome.emptyFavoritesNone')
                  : t('mahalleHome.emptyFavoritesQuery')
                : cacheEmpty
                  ? t('mahalleHome.emptyMahalle')
                  : t('mahalleHome.emptyFilter')}
            </AppText>
          </View>
        )
      }
      renderItem={renderItem}
    />
  );
}

const styles = StyleSheet.create({
  list: { flex: 1, minHeight: 0 },
  loadMore: {
    marginTop: spacing.sm,
    marginBottom: spacing.md,
    alignItems: 'center',
    minHeight: touch.min,
    justifyContent: 'center',
  },
  emptyBox: { alignItems: 'center', marginTop: 48, gap: 12, paddingHorizontal: 24 },
  empty: { textAlign: 'center', lineHeight: 22 },
});
