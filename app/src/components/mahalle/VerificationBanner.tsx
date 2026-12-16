import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing, touch } from '../../theme';
import { AppText } from '../ui';

type Props = {
  onDismiss: () => void;
  onVerify?: () => void;
  verifying?: boolean;
};

/** Soft chip: doğrulama ihtiyacı var ama turuncu alarm bandı değil. */
export function VerificationBanner({ onDismiss, onVerify, verifying }: Props) {
  return (
    <View style={styles.verifyBanner} accessibilityRole="summary">
      <Pressable
        onPress={onVerify}
        disabled={!onVerify || verifying}
        style={styles.main}
        accessibilityRole="button"
        accessibilityLabel={t('mahalleHome.verifyA11y')}
        accessibilityHint={t('mahalleHome.verifyHint')}
      >
        <Ionicons name="navigate-outline" size={16} color={colors.offer} />
        <AppText variant="caption" style={styles.text} numberOfLines={2}>
          {verifying ? t('mahalleHome.verifyBusy') : t('mahalleHome.verifyBanner')}
        </AppText>
      </Pressable>
      <Pressable
        onPress={onDismiss}
        style={styles.dismiss}
        accessibilityRole="button"
        accessibilityLabel={t('mahalleHome.dismissBannerA11y')}
      >
        <Ionicons name="close" size={18} color={colors.mutedSoft} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  verifyBanner: {
    marginHorizontal: spacing.md,
    marginTop: spacing.sm,
    backgroundColor: colors.soft,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    paddingVertical: spacing.xs,
    paddingHorizontal: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  main: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    minHeight: 40,
  },
  dismiss: {
    minWidth: touch.min,
    minHeight: touch.min,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1, flexShrink: 1, minWidth: 0, color: colors.muted, lineHeight: 18 },
});
