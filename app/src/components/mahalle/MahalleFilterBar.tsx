import { ScrollView, StyleSheet } from 'react-native';
import type { MahalleFilter } from '../../hooks/useMahalleFilters';
import { t } from '../../i18n';
import { spacing } from '../../theme';
import { FilterChip } from '../ui';

export function MahalleFilterBar({
  filter,
  counts,
  favoriteCount,
  onChange,
}: {
  filter: MahalleFilter;
  counts: { all: number; need: number; offer: number };
  favoriteCount: number;
  onChange: (f: MahalleFilter) => void;
}) {
  const chips: { key: MahalleFilter; label: string; count: number }[] = [
    { key: 'all', label: t('mahalleHome.filterAll'), count: counts.all },
    { key: 'need', label: t('mahalleHome.filterNeed'), count: counts.need },
    { key: 'offer', label: t('mahalleHome.filterOffer'), count: counts.offer },
    { key: 'favorites', label: t('mahalleHome.filterFavorites'), count: favoriteCount },
  ];

  return (
    <ScrollView
      horizontal
      nestedScrollEnabled
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={styles.filters}
      accessibilityRole="tablist"
    >
      {chips.map((c) => (
        <FilterChip
          key={c.key}
          label={c.label}
          count={c.count}
          selected={filter === c.key}
          onPress={() => onChange(c.key)}
        />
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  filters: {
    flexDirection: 'row',
    gap: 8,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
});
