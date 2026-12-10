import { ScrollView, StyleSheet } from 'react-native';
import type { MahalleFilter } from '../../hooks/useMahalleFilters';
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
    { key: 'all', label: 'Tümü', count: counts.all },
    { key: 'need', label: 'İhtiyaç', count: counts.need },
    { key: 'offer', label: 'Teklif', count: counts.offer },
    { key: 'favorites', label: 'Favoriler', count: favoriteCount },
  ];

  return (
    <ScrollView
      horizontal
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
