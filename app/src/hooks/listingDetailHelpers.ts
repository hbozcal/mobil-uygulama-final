import { t } from '../i18n';
import { containsPhoneOrIban, scrubContactLeaks } from '../lib/contactPrivacy';
import {
  favoriteKeys,
  listingKeys,
  outboxKeys,
  responseKeys,
} from '../lib/queryClient';

export function listingDetailInvalidateKeys(listingId: string) {
  return [
    listingKeys.detail(listingId),
    responseKeys.list(listingId),
    outboxKeys.pendingCount,
    favoriteKeys.listing(listingId),
  ] as const;
}

export function buildRespondMessage(
  kind: 'reply' | 'offer_help',
  messageRaw: string,
): { body: string; scrubbed: boolean } {
  const raw =
    kind === 'offer_help'
      ? t('listingDetail.replyDefaultOffer')
      : messageRaw.trim() || t('listingDetail.replyDefaultResponded');
  const scrubbed = containsPhoneOrIban(raw);
  return { body: scrubContactLeaks(raw), scrubbed };
}

export function listingEditIsDirty(
  baseline: { title: string; description: string; photoUri: string | null },
  current: { title: string; description: string; photoUri: string | null },
): boolean {
  return (
    baseline.title !== current.title ||
    baseline.description !== current.description ||
    baseline.photoUri !== current.photoUri
  );
}