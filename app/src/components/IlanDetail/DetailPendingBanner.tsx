import { StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing } from '../../theme';
import { AppText } from '../ui';

export function DetailPendingBanner({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <View style={styles.banner} accessibilityRole="alert">
      <AppText variant="bodyStrong" style={{ color: colors.need, fontSize: 13 }}>
        {t('listingDetail.pendingTitle', { count })}
      </AppText>
      <AppText variant="caption" style={{ color: colors.need, marginTop: 2 }}>
        {t('listingDetail.pendingHint')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    backgroundColor: colors.needBg,
    borderRadius: radii.md,
    padding: spacing.sm,
    marginBottom: spacing.sm,
  },
});