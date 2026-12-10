import { StyleSheet, View } from 'react-native';
import { t } from '../i18n';
import { colors, elevation, radii, spacing } from '../theme';
import { Skeleton } from './Skeleton';

export function ListingCardSkeleton({ withImage = false }: { withImage?: boolean }) {
  return (
    <View style={styles.card} accessibilityLabel={t('a11y.listingLoading')} accessibilityRole="progressbar">
      <View style={styles.bar} />
      <View style={styles.body}>
        <View style={styles.topRow}>
          <Skeleton style={{ width: 72, height: 22, borderRadius: radii.sm }} />
          <Skeleton style={{ width: 36, height: 14 }} />
        </View>
        <Skeleton style={{ width: '88%', height: 18, marginBottom: 8 }} />
        <Skeleton style={{ width: '100%', height: 14, marginBottom: 4 }} />
        <Skeleton style={{ width: '72%', height: 14, marginBottom: 10 }} />
        <Skeleton style={{ width: 140, height: 12 }} />
        {withImage ? (
          <Skeleton style={{ marginTop: 10, width: '100%', height: 140, borderRadius: radii.md }} />
        ) : null}
      </View>
    </View>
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
  bar: { width: 4, backgroundColor: colors.soft },
  body: { flex: 1, padding: spacing.md },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
});