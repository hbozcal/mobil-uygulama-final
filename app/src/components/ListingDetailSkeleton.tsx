import { StyleSheet, View } from 'react-native';
import { Skeleton } from './Skeleton';
import { colors, radii, spacing } from '../theme';

export function ListingDetailSkeleton() {
  return (
    <View style={styles.wrap} accessibilityLabel="İlan yükleniyor" accessibilityRole="progressbar">
      <Skeleton style={{ width: 72, height: 26, borderRadius: radii.sm, marginBottom: 12 }} />
      <Skeleton style={{ width: '95%', height: 28, marginBottom: 8 }} />
      <Skeleton style={{ width: '60%', height: 28, marginBottom: spacing.sm }} />
      <Skeleton style={{ width: 160, height: 14, marginBottom: spacing.md }} />
      <Skeleton style={{ width: '100%', height: 14, marginBottom: 6 }} />
      <Skeleton style={{ width: '100%', height: 14, marginBottom: 6 }} />
      <Skeleton style={{ width: '78%', height: 14, marginBottom: spacing.md }} />
      <Skeleton style={{ width: '100%', height: 220, borderRadius: radii.lg, marginBottom: spacing.md }} />
      <Skeleton style={{ width: 120, height: 16, marginBottom: 12 }} />
      <Skeleton style={{ width: '100%', height: 72, borderRadius: radii.md }} />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, flex: 1 },
});