const { mergeSnapshots } = require('../merge');
const { getMahalleSnap, emptySnap, setMahalleSnap } = require('../store');

/** @type {(mahalleId: string, snap: object) => void} */
let broadcastFn = () => {};

function setBroadcast(fn) {
  broadcastFn = fn;
}

function pullSnapshot(mahalleId) {
  return getMahalleSnap(mahalleId);
}

function pushSnapshot(mahalleId, incoming) {
  if (!incoming || typeof incoming !== 'object') {
    throw new Error('Geçersiz gövde');
  }
  if (incoming.mahalleId && incoming.mahalleId !== mahalleId) {
    throw new Error('mahalleId uyuşmazlığı');
  }

  const local = getMahalleSnap(mahalleId) || emptySnap(mahalleId);
  const candidate = {
    mahalleId,
    listings: Array.isArray(incoming.listings) ? incoming.listings : [],
    responses: Array.isArray(incoming.responses) ? incoming.responses : [],
    revisedAt: Number(incoming.revisedAt) || Date.now(),
  };

  const merged = mergeSnapshots(local, candidate);
  setMahalleSnap(mahalleId, merged);
  broadcastFn(mahalleId, merged);
  return merged;
}

function notifyMahalle(mahalleId) {
  const snap = getMahalleSnap(mahalleId);
  if (snap) broadcastFn(mahalleId, snap);
}

module.exports = { setBroadcast, pullSnapshot, pushSnapshot, notifyMahalle };