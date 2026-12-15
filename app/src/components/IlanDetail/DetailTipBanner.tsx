import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, spacing } from '../../theme';
import { AppText, Surface } from '../ui';

type DetailTipBannerProps = {
  dismissed: boolean;
  ownerPickedHelper: boolean;
  onDismiss: () => void;
  onShow: () => void;
};

export function DetailTipBanner({
  dismissed,
  ownerPickedHelper,
  onDismiss,
  onShow,
}: DetailTipBannerProps) {
  if (!dismissed) {
    return (
      <Surface style={styles.tip}>
        <View style={styles.tipHead}>
          <AppText variant="label" style={{ color: colors.muted }}>
            {t('listingDetail.tipTitle')}
          </AppText>
          <Pressable
            onPress={onDismiss}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel={t('listingDetail.tipDismissA11y')}
          >
            <AppText variant="caption" style={{ color: colors.offer }}>
              {t('listingDetail.tipDismiss')}
            </AppText>
          </Pressable>
        </View>
        <AppText variant="caption" style={{ lineHeight: 20, marginTop: 4 }}>
          {ownerPickedHelper ? t('listingDetail.tipPicked') : t('listingDetail.tipDefault')}
        </AppText>
      </Surface>
    );
  }

  return (
    <Pressable
      onPress={onShow}
      style={{ marginBottom: spacing.md, minHeight: 48, justifyContent: 'center' }}
      accessibilityRole="button"
      accessibilityLabel={t('listingDetail.tipShowA11y')}
    >
      <AppText variant="caption" style={{ color: colors.offer }}>
        {t('listingDetail.tipShow')}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tip: { marginBottom: spacing.md, shadowOpacity: 0, elevation: 0 },
  tipHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
});