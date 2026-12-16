import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing, touch } from '../../theme';
import { AppText } from '../ui';

export function MahalleHeader({
  mahalleName,
  browseRadiusM,
}: {
  mahalleName: string;
  browseRadiusM: number;
}) {
  const radiusLabel =
    browseRadiusM >= 1000 ? `${browseRadiusM / 1000} km` : `${browseRadiusM} m`;

  return (
    <View style={styles.headerRow}>
      <View style={styles.chip} accessibilityRole="text">
        <Ionicons name="location" size={14} color={colors.offer} style={{ marginRight: 4 }} />
        <AppText variant="caption" style={styles.chipText} numberOfLines={1}>
          {mahalleName
            ? t('mahalleHome.chip', { name: mahalleName, radius: radiusLabel })
            : t('mahalleHome.notSelected')}
        </AppText>
      </View>
      <Pressable
        onPress={() => router.push('/mahalle-sec')}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={t('mahalleHome.changeA11y')}
        style={styles.changeHit}
      >
        <AppText variant="bodyStrong" numberOfLines={1} style={styles.changeText}>
          {t('mahalleHome.change')}
        </AppText>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  chip: {
    flex: 1,
    flexShrink: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.offerBg,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radii.md,
  },
  chipText: { flexShrink: 1, color: colors.offer, fontFamily: 'Inter_600SemiBold' },
  changeHit: {
    flexShrink: 0,
    minHeight: touch.min,
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  changeText: { fontSize: 13, color: colors.ink },
});
