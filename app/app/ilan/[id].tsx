import { Stack, useLocalSearchParams } from 'expo-router';
import { KeyboardAvoidingView, ScrollView, StyleSheet, View } from 'react-native';
import {
  DetailBody,
  DetailHeader,
  DetailHeaderActions,
  DetailModals,
  DetailPendingBanner,
  DetailReplyForm,
  DetailResponses,
  DetailThread,
  DetailTipBanner,
} from '../../src/components/IlanDetail';
import { ListingDetailSkeleton } from '../../src/components/ListingDetailSkeleton';
import { AppText, PrimaryButton } from '../../src/components/ui';
import { useListingDetail } from '../../src/hooks/useListingDetail';
import { t } from '../../src/i18n';
import { useFormKeyboard } from '../../src/lib/useFormKeyboard';
import { colors, spacing } from '../../src/theme';

export default function IlanDetayScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const d = useListingDetail(id);
  const kb = useFormKeyboard();

  if (d.isLoading) {
    return (
      <>
        <Stack.Screen options={{ title: t('listingDetail.screenTitle') }} />
        <ListingDetailSkeleton />
      </>
    );
  }

  if (!d.listing) {
    return (
      <View style={styles.center}>
        <Stack.Screen options={{ title: t('listingDetail.screenTitle') }} />
        <AppText variant="caption">{t('listingDetail.notFound')}</AppText>
      </View>
    );
  }

  const listing = d.listing;
  const isOwner = listing.authorId === d.uid;
  const done = listing.status === 'completed';
  const ownerPickedHelper = !!d.helper;

  return (
    <>
      <Stack.Screen
        options={{
          title: t('listingDetail.screenTitle'),
          headerRight: () => (
            <DetailHeaderActions
              favorited={d.favorited}
              onShare={d.onShare}
              onToggleFavorite={d.onToggleFavorite}
              onMore={() => d.setMoreOpen(true)}
            />
          ),
        }}
      />
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: colors.canvas }}
        behavior={kb.behavior}
        keyboardVerticalOffset={kb.keyboardVerticalOffset}
      >
      <ScrollView
        contentContainerStyle={[styles.wrap, { paddingBottom: 48 + kb.androidInset }]}
        style={{ flex: 1, backgroundColor: colors.canvas }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        <DetailHeader listing={listing} />
        <DetailPendingBanner count={d.pendingOps} />
        <DetailBody
          listing={listing}
          uid={d.uid}
          busy={d.busy}
          helper={d.helper}
          onRequestWithdraw={() => d.setConfirm({ kind: 'withdraw' })}
        />
        <DetailResponses
          listing={listing}
          uid={d.uid}
          responses={d.responses}
          helper={d.helper}
          busy={d.busy}
          onOpenReport={(targetId, label) => d.openReport('response', targetId, label)}
          onRequestAccept={(response) => d.setConfirm({ kind: 'accept', response })}
        />
        <DetailThread listing={listing} responses={d.responses} helper={d.helper} />
        <DetailReplyForm
          listing={listing}
          uid={d.uid}
          message={d.message}
          busy={d.busy}
          helper={d.helper}
          onChangeMessage={d.setMessage}
          onRespond={d.onRespond}
        />
        {isOwner && !done ? (
          <View style={{ marginBottom: spacing.md }}>
            <PrimaryButton
              label={d.busy ? t('listingDetail.busy') : t('listingDetail.markComplete')}
              onPress={d.onComplete}
              disabled={d.busy}
            />
          </View>
        ) : null}
        <DetailTipBanner
          dismissed={d.tipDismissed}
          ownerPickedHelper={ownerPickedHelper}
          onDismiss={() => d.setTipDismissed(true)}
          onShow={() => d.setTipDismissed(false)}
        />
        {d.pendingOps > 0 ? (
          <AppText variant="caption" style={styles.note}>
            {t('listingDetail.offlineNote')}
          </AppText>
        ) : null}
      </ScrollView>
      </KeyboardAvoidingView>
      <DetailModals
        listing={listing}
        uid={d.uid}
        busy={d.busy}
        moreOpen={d.moreOpen}
        onMoreOpenChange={d.setMoreOpen}
        reportOpen={d.reportOpen}
        onReportOpenChange={d.setReportOpen}
        reportTarget={d.reportTarget}
        reportReason={d.reportReason}
        onReportReasonChange={d.setReportReason}
        reportReasonKey={d.reportReasonKey}
        onReportReasonKeyChange={d.setReportReasonKey}
        confirm={d.confirm}
        onConfirmChange={d.setConfirm}
        onShare={d.onShare}
        onOpenReport={d.openReport}
        onRequestBlock={() => d.setConfirm({ kind: 'block' })}
        onRunConfirm={d.runConfirm}
        onSubmitReport={d.submitReport}
      />
    </>
  );
}

const styles = StyleSheet.create({
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.canvas,
  },
  wrap: { padding: spacing.lg, backgroundColor: colors.canvas, paddingBottom: 48 },
  note: { lineHeight: 18, marginBottom: spacing.md },
});