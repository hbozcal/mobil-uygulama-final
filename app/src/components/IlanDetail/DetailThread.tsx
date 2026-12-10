import { StyleSheet, View, type ViewStyle } from 'react-native';
import { t } from '../../i18n';
import { formatRelativeTimeTr } from '../../lib/relativeTime';
import { colors, spacing } from '../../theme';
import type { Listing, ListingResponse } from '../../types';
import { AppText, Surface } from '../ui';

type DetailThreadProps = {
  listing: Listing;
  responses: ListingResponse[] | undefined;
  helper?: ListingResponse;
};

/** Kabul sonrası sahip ↔ seçilen komşu mesaj zinciri (Faz 11 iskelet). */
export function DetailThread({ listing, responses, helper }: DetailThreadProps) {
  if (!helper) return null;

  const peerIds = new Set([listing.authorId, helper.fromUserId]);
  const thread = (responses ?? [])
    .filter((r) => peerIds.has(r.fromUserId) && (r.kind === 'reply' || r.kind === 'accept'))
    .slice()
    .sort((a, b) => a.createdAt - b.createdAt);

  return (
    <View style={{ marginBottom: spacing.md }}>
      <AppText variant="label" style={{ marginBottom: spacing.sm }}>
        {t('listingDetail.threadTitle')}
      </AppText>
      {thread.length === 0 ? (
        <AppText variant="caption" style={{ color: colors.mutedSoft, lineHeight: 20 }}>
          {t('listingDetail.threadEmpty')}
        </AppText>
      ) : (
        thread.map((r) => {
          const mine = r.fromUserId === listing.authorId;
          return (
            <Surface
              key={r.id}
              style={
                StyleSheet.flatten([
                  styles.bubble,
                  mine ? styles.ownerBubble : styles.peerBubble,
                ]) as ViewStyle
              }
            >
              <AppText variant="caption" style={{ color: colors.mutedSoft, marginBottom: 4 }}>
                {r.fromUserName} · {formatRelativeTimeTr(r.createdAt)}
              </AppText>
              <AppText variant="body" style={{ fontSize: 15, lineHeight: 22 }}>
                {r.message}
              </AppText>
            </Surface>
          );
        })
      )}
      <AppText variant="caption" style={{ marginTop: 6, color: colors.mutedSoft, lineHeight: 18 }}>
        {t('listingDetail.threadHint')}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  bubble: { marginBottom: 8, paddingVertical: 10, paddingHorizontal: 12 },
  ownerBubble: { borderLeftWidth: 3, borderLeftColor: colors.offer },
  peerBubble: { borderLeftWidth: 3, borderLeftColor: colors.need },
});
