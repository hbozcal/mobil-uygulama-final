import Constants from 'expo-constants';
import { Platform } from 'react-native';
import { isOnline } from '../repository/syncRepo';
import { getApiBaseUrl } from '../services/apiConfig';
import { deletePushToken, putPushToken } from '../services/sessionApi';
import { reportSilent } from './reportError';
import { ensureSessionToken, getSession, updateSession } from './session';
import { withTimeout } from './withTimeout';

type NotificationsModule = typeof import('expo-notifications');

let notificationHandlerReady = false;

function ensureNotificationHandler(Notifications: NotificationsModule) {
  if (notificationHandlerReady || Platform.OS === 'web') return;
  notificationHandlerReady = true;
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: false,
      shouldSetBadge: false,
    }),
  });
}

/** Web paketinde expo-notifications / expo-device yüklenmesin. */
async function nativeNotifications(): Promise<NotificationsModule | null> {
  if (Platform.OS === 'web') return null;
  return import('expo-notifications');
}

async function nativeIsDevice(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  const Device = await import('expo-device');
  return !!Device.isDevice;
}

export async function isPushEnabledLocally(): Promise<boolean> {
  const s = await getSession();
  return s.pushEnabled === true;
}

export async function registerPushNotifications(opts?: {
  /** false: izin penceresi açma (bootstrap / yanıt sonrası). */
  requestPermission?: boolean;
}): Promise<{
  enabled: boolean;
  stub: boolean;
}> {
  const requestPermission = opts?.requestPermission !== false;
  let stub = false;
  try {
    if (Platform.OS === 'web') {
      stub = true;
      if (requestPermission) await updateSession({ pushEnabled: false });
      return { enabled: false, stub };
    }
    const Notifications = await nativeNotifications();
    if (!Notifications) return { enabled: false, stub: true };
    ensureNotificationHandler(Notifications);
    const device = await nativeIsDevice();
    if (!device) {
      stub = true;
      if (requestPermission) await updateSession({ pushEnabled: true });
      return { enabled: true, stub };
    }

    const existing = await withTimeout(
      Notifications.getPermissionsAsync(),
      8_000,
      'push-permission-timeout',
    );
    let finalStatus = existing.status;
    if (existing.status !== 'granted') {
      if (!requestPermission) return { enabled: false, stub: true };
      const asked = await withTimeout(
        Notifications.requestPermissionsAsync(),
        45_000,
        'push-permission-timeout',
      );
      finalStatus = asked.status;
    }
    if (finalStatus !== 'granted') {
      await updateSession({ pushEnabled: false });
      return { enabled: false, stub: false };
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const tokenResult = await withTimeout(
      Notifications.getExpoPushTokenAsync(projectId ? { projectId } : undefined),
      12_000,
      'push-token-timeout',
    );
    const token = tokenResult.data;
    const platform = Platform.OS === 'ios' ? 'ios' : 'android';

    const session = await ensureSessionToken();
    if ((await isOnline()) && getApiBaseUrl()) {
      try {
        await putPushToken(session.uid, { token, platform });
      } catch (e) {
        reportSilent(e, { where: 'push.putPushToken' });
        stub = true;
      }
    } else {
      stub = true;
    }

    await updateSession({ pushEnabled: true });
    return { enabled: true, stub };
  } catch (e) {
    // Zaman aşımı / ağ: kullanıcı açtıysa kapatma; sonraki soft sync dener.
    reportSilent(e, { where: 'push.registerPushNotifications' });
    return { enabled: false, stub: true };
  }
}

export async function unregisterPushNotifications(): Promise<void> {
  const session = await ensureSessionToken();
  if ((await isOnline()) && getApiBaseUrl()) {
    try {
      await deletePushToken(session.uid);
    } catch (e) {
      reportSilent(e, { where: 'push.deletePushToken' });
    }
  }
  await updateSession({ pushEnabled: false });
}

/** Bootstrap / yanıt sonrası: izin penceresi açmadan, kullanıcı açmışsa token gönder. */
export async function softSyncPushToken(): Promise<void> {
  if (Platform.OS === 'web') return;
  const s = await getSession();
  if (!s.pushEnabled) return;
  try {
    await registerPushNotifications({ requestPermission: false });
  } catch (e) {
    reportSilent(e, { where: 'push.softSyncPushToken' });
  }
}