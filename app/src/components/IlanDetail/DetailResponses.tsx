import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, spacing } from '../../theme';
import type { Listing, ListingResponse } from '../../types';
import { AppText, PrimaryButton, Surface } from '../ui';

type DetailResponsesProps = {
  listing: Listing;
  uid: string;
  responses: ListingResponse[];
  helper?: ListingResponse;
  busy: boolean;
  onOpenReport: (targetId: string, label: string) => void;
  onRequestAccept: (response: ListingResponse) => void;
};

export const DetailResponses = memo(function DetailResponses({
  listing,
  uid,
  responses,
  helper,
  busy,
  onOpenReport,
  onRequestAccept,
}: DetailResponsesProps) {
  const isOwner = listing.authorId === uid;
  const done = listing.status === 'completed';
  const ownerPickedHelper = !!helper;

  return (
    <>
      <AppText variant="label" style={{ marginBottom: 8, color: colors.muted }}>
        {t('listingDetail.responsesTitle', { count: responses.length })}
      </AppText>
      {responses.length === 0 ? (
        <AppText variant="caption" style={{ marginBottom: spacing.md }}>
          {t('listingDetail.responsesEmpty')}
        </AppText>
      ) : (
        responses.map((r) => {
          const isChosen = helper?.id === r.id;
          return (
            <Surface key={r.id} style={styles.response}>
              <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
                {r.fromUserName}
                {isChosen ? t('listingDetail.responseChosen') : ''}
              </AppText>
              <AppText variant="caption" style={{ marginTop: 4 }}>
                {r.message}
              </AppText>
              {r.fromUserId !== uid ? (
                <Pressable
                  onPress={() =>
                    onOpenReport(
                      r.id,
                      t('listingDetail.reportResponseTarget', { name: r.fromUserName }),
                    )
                  }
                  hitSlop={6}
                  accessibilityRole="button"
                  accessibilityLabel={t('listingDetail.reportResponseA11y')}
                  style={{ marginTop: 6, alignSelf: 'flex-start' }}
                >
                  <AppText variant="caption" style={{ color: colors.muted, fontSize: 12 }}>
                    {t('listingDetail.reportResponse')}
                  </AppText>
                </Pressable>
              ) : null}
              {isOwner && !done && !ownerPickedHelper && r.fromUserId !== uid ? (
                <View style={{ marginTop: 10 }}>
                  <PrimaryButton
                    label={busy ? t('listingDetail.busy') : t('listingDetail.acceptResponse')}
                    onPress={() => onRequestAccept(r)}
                    disabled={busy}
                    tone="offer"
                  />
                </View>
              ) : null}
            </Surface>
          );
        })
      )}
    </>
  );
});

const styles = StyleSheet.create({
  response: { marginBottom: spacing.sm, shadowOpacity: 0, elevation: 0 },
});