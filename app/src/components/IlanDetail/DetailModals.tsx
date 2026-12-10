import { Ionicons } from '@expo/vector-icons';
import { Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import {
  type ReportReasonKey,
  reportReasonKeys,
  reportReasonLabel,
  t,
} from '../../i18n';
import type { ListingConfirm, ReportTarget } from '../../hooks/useListingDetail';
import { colors, radii, spacing } from '../../theme';
import type { Listing } from '../../types';
import type { ReportTargetType } from '../../services/reportsApi';
import { ConfirmModal } from '../ui/ConfirmModal';
import { AppText, PrimaryButton, SecondaryButton } from '../ui';

type DetailModalsProps = {
  listing: Listing;
  uid: string;
  busy: boolean;
  moreOpen: boolean;
  onMoreOpenChange: (open: boolean) => void;
  reportOpen: boolean;
  onReportOpenChange: (open: boolean) => void;
  reportTarget: ReportTarget | null;
  reportReason: string;
  onReportReasonChange: (text: string) => void;
  reportReasonKey: ReportReasonKey | null;
  onReportReasonKeyChange: (key: ReportReasonKey | null) => void;
  confirm: ListingConfirm;
  onConfirmChange: (next: ListingConfirm) => void;
  onShare: () => void;
  onOpenReport: (type: ReportTargetType, targetId: string, label: string) => void;
  onRequestBlock: () => void;
  onRunConfirm: () => void;
  onSubmitReport: () => void;
};

export function DetailModals({
  listing,
  uid,
  busy,
  moreOpen,
  onMoreOpenChange,
  reportOpen,
  onReportOpenChange,
  reportTarget,
  reportReason,
  onReportReasonChange,
  reportReasonKey,
  onReportReasonKeyChange,
  confirm,
  onConfirmChange,
  onShare,
  onOpenReport,
  onRequestBlock,
  onRunConfirm,
  onSubmitReport,
}: DetailModalsProps) {
  const isOwner = listing.authorId === uid;

  const confirmVisible = confirm !== null;
  let confirmTitle = '';
  let confirmMessage = '';
  let confirmLabel = '';
  let confirmDestructive = false;

  if (confirm?.kind === 'withdraw') {
    confirmTitle = t('listingDetail.confirmWithdrawTitle');
    confirmMessage = t('listingDetail.confirmWithdrawBody');
    confirmLabel = t('listingDetail.confirmWithdrawAction');
    confirmDestructive = true;
  } else if (confirm?.kind === 'accept') {
    confirmTitle = t('listingDetail.confirmAcceptTitle');
    confirmMessage = t('listingDetail.confirmAcceptBody', { name: confirm.response.fromUserName });
    confirmLabel = t('listingDetail.confirmAcceptAction');
  } else if (confirm?.kind === 'block') {
    confirmTitle = t('listingDetail.confirmBlockTitle');
    confirmMessage = t('listingDetail.confirmBlockBody', { name: listing.authorName });
    confirmLabel = t('listingDetail.confirmBlockAction');
    confirmDestructive = true;
  }

  return (
    <>
      <Modal
        visible={moreOpen}
        transparent
        animationType="fade"
        onRequestClose={() => onMoreOpenChange(false)}
        accessibilityViewIsModal
      >
        <Pressable style={styles.modalBackdrop} onPress={() => onMoreOpenChange(false)}>
          <View style={styles.modalCard}>
            <AppText variant="headline" style={{ marginBottom: spacing.sm }}>
              {t('listingDetail.moreTitle')}
            </AppText>
            <Pressable
              style={styles.menuRow}
              onPress={() => {
                onMoreOpenChange(false);
                onShare();
              }}
              accessibilityRole="button"
              accessibilityLabel={t('listingDetail.share')}
            >
              <Ionicons name="share-outline" size={20} color={colors.ink} />
              <AppText variant="bodyStrong" style={{ marginLeft: 10 }} numberOfLines={1}>
                {t('listingDetail.share')}
              </AppText>
            </Pressable>
            <Pressable
              style={styles.menuRow}
              onPress={() => onOpenReport('listing', listing.id, listing.title)}
              accessibilityRole="button"
              accessibilityLabel={t('listingDetail.report')}
            >
              <Ionicons name="flag-outline" size={20} color={colors.ink} />
              <AppText variant="bodyStrong" style={{ marginLeft: 10 }} numberOfLines={1}>
                {t('listingDetail.report')}
              </AppText>
            </Pressable>
            {!isOwner ? (
              <Pressable
                style={styles.menuRow}
                onPress={() => {
                  onMoreOpenChange(false);
                  onRequestBlock();
                }}
                accessibilityRole="button"
                accessibilityLabel={t('listingDetail.blockUserA11y')}
              >
                <Ionicons name="ban-outline" size={20} color={colors.danger} />
                <AppText
                  variant="bodyStrong"
                  style={{ marginLeft: 10, color: colors.danger }}
                  numberOfLines={1}
                >
                  {t('listingDetail.block')}
                </AppText>
              </Pressable>
            ) : null}
            <View style={{ marginTop: spacing.sm }}>
              <SecondaryButton label={t('listingDetail.close')} onPress={() => onMoreOpenChange(false)} />
            </View>
          </View>
        </Pressable>
      </Modal>

      <Modal
        visible={reportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => onReportOpenChange(false)}
        accessibilityViewIsModal
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <AppText variant="headline" style={{ marginBottom: 6 }}>
              {t('listingDetail.reportModalTitle')}
            </AppText>
            <AppText variant="caption" style={{ marginBottom: spacing.sm, lineHeight: 20 }}>
              {reportTarget?.label ?? t('listingDetail.reportTargetFallback')}
            </AppText>
            <View style={styles.reasonWrap}>
              {reportReasonKeys.map((key) => {
                const label = reportReasonLabel(key);
                return (
                  <Pressable
                    key={key}
                    onPress={() => onReportReasonKeyChange(key)}
                    accessibilityRole="radio"
                    accessibilityState={{ selected: reportReasonKey === key }}
                    accessibilityLabel={t('listingDetail.reportReasonA11y', { reason: label })}
                    style={[styles.reasonChip, reportReasonKey === key && styles.reasonChipOn]}
                  >
                    <AppText
                      variant="caption"
                      numberOfLines={1}
                      style={{
                        fontFamily: 'Inter_600SemiBold',
                        color: reportReasonKey === key ? colors.white : colors.ink,
                      }}
                    >
                      {label}
                    </AppText>
                  </Pressable>
                );
              })}
            </View>
            <TextInput
              style={styles.input}
              value={reportReason}
              onChangeText={onReportReasonChange}
              placeholder={
                reportReasonKey === 'other' || !reportReasonKey
                  ? t('listingDetail.reportPlaceholderOther')
                  : t('listingDetail.reportPlaceholderNote')
              }
              placeholderTextColor={colors.mutedSoft}
              multiline
              accessibilityLabel={t('listingDetail.reportInputA11y')}
            />
            <View style={styles.row}>
              <View style={{ flex: 1 }}>
                <SecondaryButton
                  label={t('listingDetail.cancel')}
                  onPress={() => onReportOpenChange(false)}
                />
              </View>
              <View style={{ flex: 1 }}>
                <PrimaryButton
                  label={busy ? t('listingDetail.busy') : t('listingDetail.submit')}
                  onPress={onSubmitReport}
                  disabled={busy}
                />
              </View>
            </View>
          </View>
        </View>
      </Modal>

      <ConfirmModal
        visible={confirmVisible}
        title={confirmTitle}
        message={confirmMessage}
        confirmLabel={confirmLabel}
        destructive={confirmDestructive}
        busy={busy}
        onCancel={() => onConfirmChange(null)}
        onConfirm={onRunConfirm}
      />
    </>
  );
}

const styles = StyleSheet.create({
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'center',
    padding: spacing.lg,
  },
  modalCard: {
    backgroundColor: colors.white,
    borderRadius: radii.lg,
    padding: spacing.lg,
    borderWidth: 1,
    borderColor: colors.line,
  },
  menuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 48,
    paddingVertical: 4,
  },
  reasonWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: spacing.sm,
  },
  reasonChip: {
    minHeight: 48,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
    justifyContent: 'center',
  },
  reasonChipOn: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  input: {
    minHeight: 48,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
    borderRadius: radii.md,
    paddingHorizontal: 14,
    paddingVertical: 12,
    color: colors.ink,
    fontFamily: 'Inter_400Regular',
    fontSize: 15,
    marginBottom: 10,
  },
  row: { flexDirection: 'row', gap: 10 },
});