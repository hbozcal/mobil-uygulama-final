import { Modal, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing } from '../../theme';
import { AppText, PrimaryButton, SecondaryButton } from '../ui';

type ConfirmModalProps = {
  visible: boolean;
  title: string;
  message: string;
  confirmLabel: string;
  cancelLabel?: string;
  destructive?: boolean;
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
};

export function ConfirmModal({
  visible,
  title,
  message,
  confirmLabel,
  cancelLabel,
  destructive,
  busy,
  onCancel,
  onConfirm,
}: ConfirmModalProps) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      accessibilityViewIsModal
    >
      <View style={styles.backdrop}>
        <View style={styles.card} accessibilityRole="alert">
          <AppText variant="headline" style={{ marginBottom: spacing.sm }}>
            {title}
          </AppText>
          <AppText variant="caption" style={{ marginBottom: spacing.md, lineHeight: 20 }}>
            {message}
          </AppText>
          <View style={styles.row}>
            <View style={{ flex: 1 }}>
              <SecondaryButton
                label={cancelLabel ?? t('common.cancel')}
                onPress={onCancel}
              />
            </View>
            <View style={{ flex: 1 }}>
              <PrimaryButton
                label={busy ? t('listingDetail.busy') : confirmLabel}
                onPress={onConfirm}
                disabled={busy}
                tone={destructive ? 'need' : 'offer'}
              />
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  card: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  row: { flexDirection: 'row', gap: 10 },
});