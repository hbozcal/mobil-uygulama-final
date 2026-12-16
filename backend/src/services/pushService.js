const { getSession } = require('../store');
const logger = require('../lib/logger');

const EXPO_PUSH_URL = 'https://exp.host/--/api/v2/push/send';
const PUSH_TIMEOUT_MS = 8_000;

/**
 * Expo Push API ile tek alıcıya bildirim (en iyi çaba; hata uygulamayı bozmaz).
 */
async function sendExpoPush(token, { title, body, data } = {}) {
  if (!token || typeof token !== 'string' || !token.startsWith('ExponentPushToken')) {
    return { ok: false, skipped: true };
  }
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), PUSH_TIMEOUT_MS);
  try {
    const res = await fetch(EXPO_PUSH_URL, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        to: token,
        title: title || 'KomşuKapısı',
        body: body || '',
        sound: 'default',
        data: data || {},
      }),
      signal: controller.signal,
    });
    if (!res.ok) {
      logger.warn('push.expo.http', { status: res.status });
      return { ok: false, status: res.status };
    }
    return { ok: true };
  } catch (e) {
    logger.warn('push.expo.error', { message: e?.message });
    return { ok: false, error: e?.message };
  } finally {
    clearTimeout(timer);
  }
}

async function notifyUser(uid, payload) {
  if (!uid) return { ok: false, skipped: true };
  const session = getSession(uid);
  if (!session?.pushToken) return { ok: false, skipped: true };
  return sendExpoPush(session.pushToken, payload);
}

/** Yanıt gelince ilan sahibine push. */
async function notifyListingOwnerOnReply(listing, response) {
  const ownerId = listing?.authorId;
  if (!ownerId || ownerId === response?.fromUserId) return;
  return notifyUser(ownerId, {
    title: 'Yeni komşu yanıtı',
    body: `${response.fromUserName || 'Komşu'}: ${(response.message || '').slice(0, 80)}`,
    data: { type: 'reply', listingId: listing.id, responseId: response.id },
  });
}

/** Kabul edilince yanıtlayana push. */
async function notifyHelperOnAccept(listing, response) {
  const helperId = response?.fromUserId;
  if (!helperId || helperId === listing?.authorId) return;
  return notifyUser(helperId, {
    title: 'Yanıtın kabul edildi',
    body: listing?.title
      ? `"${String(listing.title).slice(0, 60)}" için seçildin`
      : 'Bir komşu yanıtını kabul etti',
    data: { type: 'accept', listingId: listing.id, responseId: response.id },
  });
}

module.exports = {
  sendExpoPush,
  notifyUser,
  notifyListingOwnerOnReply,
  notifyHelperOnAccept,
};
