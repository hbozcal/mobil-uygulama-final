import { t } from '../i18n';
import { useUiToastStore } from '../store/uiToastStore';
import { softSyncPushToken } from './push';
import { reportSilent } from './reportError';

export type ThreadNotifyKind = 'reply' | 'accept';

/**
 * Thread push stub (Faz 11).
 *
 * Soft-calls existing Expo push registration so the device token stays warm when
 * a reply or accept happens. Full peer fan-out (owner ← reply, helper ← accept)
 * still needs server-side Expo push; until then callers can show a local i18n toast
 * via `localToast` as a stand-in.
 */
export async function notifyThreadEvent(
  kind: ThreadNotifyKind,
  opts?: { localToast?: boolean },
): Promise<void> {
  try {
    await softSyncPushToken();
  } catch (e) {
    reportSilent(e, { where: 'threadNotify.softSyncPushToken' });
  }
  if (opts?.localToast) {
    useUiToastStore.getState().show(
      kind === 'accept' ? t('inbox.notifyAccept') : t('inbox.notifyReply'),
    );
  }
}
