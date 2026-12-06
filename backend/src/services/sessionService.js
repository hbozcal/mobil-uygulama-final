const { getSession, setSession, newId } = require('../store');

function createSession({ displayName, mahalleId } = {}) {
  const uid = newId('u');
  return setSession({
    uid,
    displayName: displayName?.trim() || 'Komşu',
    mahalleId: mahalleId ?? null,
    updatedAt: Date.now(),
  });
}

function patchSession(uid, { displayName, mahalleId } = {}) {
  const existing = getSession(uid);
  if (!existing) return null;
  return setSession({
    ...existing,
    displayName:
      displayName !== undefined ? displayName.trim() || existing.displayName : existing.displayName,
    mahalleId: mahalleId !== undefined ? mahalleId : existing.mahalleId,
    updatedAt: Date.now(),
  });
}

module.exports = { createSession, patchSession };