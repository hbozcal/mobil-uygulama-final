const crypto = require('crypto');
const { getSession, setSession, newId } = require('../store');

function newSessionToken() {
  return crypto.randomBytes(32).toString('hex');
}

function sessionCreatePayload(session) {
  return {
    uid: session.uid,
    token: session.token,
    displayName: session.displayName,
    mahalleId: session.mahalleId,
    updatedAt: session.updatedAt,
  };
}

function sessionPublicPayload(session) {
  const payload = {
    uid: session.uid,
    displayName: session.displayName,
    mahalleId: session.mahalleId,
    updatedAt: session.updatedAt,
  };
  if (session.mahalleVerified === true) {
    payload.mahalleVerified = true;
  }
  return payload;
}

function createSession({ displayName, mahalleId, uid: requestedUid } = {}) {
  // Çevrimdışı ilanlar yerel uid ile yazılır; ilk oturum o uid'yi alsın.
  const reuse =
    typeof requestedUid === 'string' &&
    /^u_[A-Za-z0-9_]{6,64}$/.test(requestedUid) &&
    !getSession(requestedUid);
  const uid = reuse ? requestedUid : newId('u');
  const session = setSession({
    uid,
    token: newSessionToken(),
    displayName: displayName?.trim() || 'Komşu',
    mahalleId: mahalleId ?? null,
    updatedAt: Date.now(),
  });
  return sessionCreatePayload(session);
}

function patchSession(uid, { displayName, mahalleId, mahalleVerified } = {}) {
  const existing = getSession(uid);
  if (!existing) return null;
  const session = setSession({
    ...existing,
    displayName:
      displayName !== undefined ? displayName.trim() || existing.displayName : existing.displayName,
    mahalleId: mahalleId !== undefined ? mahalleId : existing.mahalleId,
    mahalleVerified:
      mahalleVerified !== undefined ? !!mahalleVerified : existing.mahalleVerified,
    updatedAt: Date.now(),
  });
  return sessionPublicPayload(session);
}

function applyMahalleVerification(uid, mahalleId) {
  const existing = getSession(uid);
  if (!existing) return null;
  const session = setSession({
    ...existing,
    mahalleId,
    mahalleVerified: true,
    updatedAt: Date.now(),
  });
  return sessionPublicPayload(session);
}

function setPushToken(uid, { token, platform } = {}) {
  const existing = getSession(uid);
  if (!existing) return null;
  const tokenStr = token != null ? String(token).trim() : '';
  if (!tokenStr) {
    throw Object.assign(new Error('token gerekli'), { httpStatus: 400 });
  }
  const plat =
    platform === 'android' || platform === 'ios' ? platform : existing.pushPlatform ?? undefined;
  const session = setSession({
    ...existing,
    pushToken: tokenStr,
    pushPlatform: plat,
    updatedAt: Date.now(),
  });
  return sessionPublicPayload(session);
}

function clearPushToken(uid) {
  const existing = getSession(uid);
  if (!existing) return null;
  const { pushToken, pushPlatform, ...rest } = existing;
  const session = setSession({
    ...rest,
    updatedAt: Date.now(),
  });
  return sessionPublicPayload(session);
}

module.exports = {
  createSession,
  patchSession,
  applyMahalleVerification,
  setPushToken,
  clearPushToken,
  sessionCreatePayload,
  sessionPublicPayload,
};