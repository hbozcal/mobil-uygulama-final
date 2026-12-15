import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { isOnline } from '../repository/syncRepo';
import { getApiBaseUrl } from '../services/apiConfig';
import { deletePushToken, putPushToken } from '../services/sessionApi';
import { reportSilent } from './reportError';
import { ensureSessionToken, getSession, updateSession } from './session';

/** Uygulama ön plandayken banner göstermeyi bırak (iskelet). */
Notifications.setNotificationHandler({
  handleNotification: async () => ({
    shouldShowBanner: true,
    shouldShowList: true,
    shouldPlaySound: false,
    shouldSetBadge: false,
  }),
});

export async function isPushEnabledLocally(): Promise<boolean> {
  const s = await getSession();
  return s.pushEnabled === true;
}

export async function registerPushNotifications(): Promise<{
  enabled: boolean;
  stub: boolean;
}> {
  let stub = false;
  try {
    if (!Device.isDevice) {
      stub = true;
      await updateSession({ pushEnabled: true });
      return { enabled: true, stub };
    }

    const { status: existing } = await Notifications.getPermissionsAsync();
    let finalStatus = existing;
    if (existing !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      await updateSession({ pushEnabled: false });
      return { enabled: false, stub: false };
    }

    const projectId = Constants.expoConfig?.extra?.eas?.projectId as string | undefined;
    const tokenResult = await Notifications.getExpoPushTokenAsync(
      projectId ? { projectId } : undefined,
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
    reportSilent(e, { where: 'push.registerPushNotifications' });
    await updateSession({ pushEnabled: true });
    return { enabled: true, stub: true };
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

/** Bootstrap: izin istemeden, kullanıcı açmışsa token göndermeyi dene. */
export async function softSyncPushToken(): Promise<void> {
  const s = await getSession();
  if (!s.pushEnabled) return;
  try {
    await registerPushNotifications();
  } catch (e) {
    reportSilent(e, { where: 'push.softSyncPushToken' });
  }
}