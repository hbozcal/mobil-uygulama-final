import { softSyncPushToken } from './push';
import { reportSilent } from './reportError';

export type ThreadNotifyKind = 'reply' | 'accept';

/**
 * Yanıt / kabul sonrası: Expo push token’ını sıcak tut.
 * Peer bildirimi yalnızca sunucu `pushService` ile gider.
 * Aktöre yerel “yeni yanıt” bildirimi gösterme (yanlış alıcı UX’i).
 */
export async function notifyThreadEvent(
  _kind: ThreadNotifyKind,
  _opts?: { localToast?: boolean; title?: string; body?: string },
): Promise<void> {
  try {
    await softSyncPushToken();
  } catch (e) {
    reportSilent(e, { where: 'threadNotify.softSyncPushToken' });
  }
}
