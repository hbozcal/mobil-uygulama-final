import {
  KeyboardAvoidingView,
  Modal,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { t } from '../../i18n';
import { useFormKeyboard } from '../../lib/useFormKeyboard';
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
  const insets = useSafeAreaInsets();
  const kb = useFormKeyboard({ header: false });
  const { height: winH, width: winW } = useWindowDimensions();
  const narrow = winW < 360;
  const maxCardH = Math.max(220, winH - insets.top - insets.bottom - spacing.lg * 2);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      accessibilityViewIsModal
    >
      <KeyboardAvoidingView style={styles.flex} behavior={kb.behavior}>
      <View
        style={[
          styles.backdrop,
          {
            paddingTop: insets.top + spacing.md,
            paddingBottom: insets.bottom + spacing.md + kb.androidInset,
          },
        ]}
      >
        <View style={[styles.card, { maxHeight: maxCardH }]} accessibilityRole="alert">
          <AppText variant="headline" style={{ marginBottom: spacing.sm }}>
            {title}
          </AppText>
          <ScrollView
            style={{ maxHeight: Math.max(96, maxCardH - 168), flexGrow: 0 }}
            contentContainerStyle={{ paddingBottom: spacing.sm }}
            keyboardShouldPersistTaps="handled"
            bounces={false}
          >
            <AppText variant="caption" style={{ marginBottom: spacing.md, lineHeight: 20 }}>
              {message}
            </AppText>
          </ScrollView>
          <View style={[styles.row, narrow && styles.rowStack]}>
            <View style={narrow ? styles.actionStack : styles.action}>
              <SecondaryButton
                label={cancelLabel ?? t('common.cancel')}
                onPress={onCancel}
              />
            </View>
            <View style={narrow ? styles.actionStack : styles.action}>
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
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    paddingHorizontal: spacing.lg,
  },
  card: {
    width: '100%',
    maxWidth: 420,
    alignSelf: 'center',
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  row: { flexDirection: 'row', gap: 10 },
  rowStack: { flexDirection: 'column' },
  action: { flex: 1, minWidth: 0 },
  actionStack: { minWidth: 0 },
});