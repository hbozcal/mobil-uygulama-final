import { StyleSheet, TextInput, View } from 'react-native';
import { t } from '../../i18n';
import { colors, radii, spacing } from '../../theme';
import type { Listing, ListingResponse } from '../../types';
import { AppText, PrimaryButton, SecondaryButton } from '../ui';

type DetailReplyFormProps = {
  listing: Listing;
  uid: string;
  message: string;
  busy: boolean;
  helper?: ListingResponse;
  onChangeMessage: (text: string) => void;
  onRespond: (kind: 'reply' | 'offer_help') => void;
};

export function DetailReplyForm({
  listing,
  uid,
  message,
  busy,
  helper,
  onChangeMessage,
  onRespond,
}: DetailReplyFormProps) {
  const isOwner = listing.authorId === uid;
  const done = listing.status === 'completed';
  const isHelper = !!helper && helper.fromUserId === uid;

  if (done) return null;

  if (helper) {
    if (!isOwner && !isHelper) return null;
    return (
      <View style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
        <TextInput
          style={styles.input}
          value={message}
          onChangeText={onChangeMessage}
          placeholder={t('listingDetail.replyPlaceholder')}
          placeholderTextColor={colors.mutedSoft}
          accessibilityLabel={t('listingDetail.replyInputA11y')}
          maxLength={280}
        />
        <AppText variant="caption" style={{ marginBottom: 8, color: colors.mutedSoft }}>
          {t('listingDetail.replyCounter', { len: message.length })}
        </AppText>
        <PrimaryButton
          label={busy ? t('listingDetail.busy') : t('listingDetail.threadSend')}
          onPress={() => {
            if (!busy && message.trim()) onRespond('reply');
          }}
          disabled={busy || !message.trim()}
        />
        <AppText variant="caption" style={{ marginTop: 8, lineHeight: 18 }}>
          {t('listingDetail.threadHint')}
        </AppText>
      </View>
    );
  }

  if (isOwner) return null;

  return (
    <View style={{ marginTop: spacing.sm, marginBottom: spacing.md }}>
      <TextInput
        style={styles.input}
        value={message}
        onChangeText={onChangeMessage}
        placeholder={t('listingDetail.replyPlaceholder')}
        placeholderTextColor={colors.mutedSoft}
        accessibilityLabel={t('listingDetail.replyInputA11y')}
        maxLength={280}
      />
      <AppText variant="caption" style={{ marginBottom: 8, color: colors.mutedSoft }}>
        {t('listingDetail.replyCounter', { len: message.length })}
      </AppText>
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <SecondaryButton
            label={busy ? t('listingDetail.busy') : t('listingDetail.replyButton')}
            onPress={() => {
              if (!busy) onRespond('reply');
            }}
          />
        </View>
        <View style={{ flex: 1.35, minWidth: 0 }}>
          <PrimaryButton
            label={busy ? t('listingDetail.busy') : t('listingDetail.offerHelpButton')}
            onPress={() => onRespond('offer_help')}
            disabled={busy}
            tone="offer"
          />
        </View>
      </View>
      <AppText variant="caption" style={{ marginTop: 8, lineHeight: 18 }}>
        {t('listingDetail.replyHint')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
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
