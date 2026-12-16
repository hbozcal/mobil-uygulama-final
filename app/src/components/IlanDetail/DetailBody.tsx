import { Image } from 'expo-image';
import { type Href, router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing } from '../../theme';
import type { Listing, ListingResponse } from '../../types';
import { AppText, SecondaryButton, Surface } from '../ui';

type DetailBodyProps = {
  listing: Listing;
  uid: string;
  busy: boolean;
  helper?: ListingResponse;
  onRequestWithdraw: () => void;
};

export function DetailBody({
  listing,
  uid,
  busy,
  helper,
  onRequestWithdraw,
}: DetailBodyProps) {
  const isOwner = listing.authorId === uid;
  const done = listing.status === 'completed';

  return (
    <>
      {!!listing.description && (
        <AppText variant="body" style={{ marginBottom: spacing.md, fontSize: 16, lineHeight: 24 }}>
          {listing.description}
        </AppText>
      )}
      {!!listing.imageUri && (
        <Image
          source={{ uri: listing.imageUri }}
          style={styles.photo}
          accessibilityLabel={t('listingDetail.photoA11y')}
        />
      )}
      {isOwner && !done ? (
        <View style={[styles.row, { marginBottom: spacing.md }]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <SecondaryButton
              label={t('listingDetail.edit')}
              onPress={() => router.push(`/ilan/${listing.id}/duzenle` as Href)}
            />
          </View>
          <View style={{ flex: 1, minWidth: 0 }}>
            <SecondaryButton
              label={busy ? t('listingDetail.busy') : t('listingDetail.withdraw')}
              onPress={onRequestWithdraw}
            />
          </View>
        </View>
      ) : null}
      {helper ? (
        <Surface style={styles.acceptedBanner}>
          <AppText variant="bodyStrong" style={{ fontSize: 14 }}>
            {t('listingDetail.acceptedWith', { name: helper.fromUserName })}
          </AppText>
          <AppText variant="caption" style={{ marginTop: 4, lineHeight: 20 }}>
            {t('listingDetail.acceptedHint')}
          </AppText>
        </Surface>
      ) : null}
    </>
  );
}

const styles = StyleSheet.create({
  photo: {
    width: '100%',
    height: 220,
    borderRadius: radii.lg,
    backgroundColor: colors.line,
    marginBottom: spacing.md,
  },
  row: { flexDirection: 'row', gap: 10 },
  acceptedBanner: {
    marginBottom: spacing.md,
    backgroundColor: colors.offerBg,
    shadowOpacity: 0,
    elevation: 0,
  },
});