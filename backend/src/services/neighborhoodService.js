const crypto = require('crypto');

/** Aynı kayıtlar: app/src/data/neighborhoods.ts */
const NEIGHBORHOODS = [
  { id: 'yesiltepe', name: 'Yeşiltepe', city: 'İstanbul' },
  { id: 'cicek', name: 'Çiçek Mahallesi', city: 'Ankara' },
  { id: 'sahil', name: 'Sahil Sitesi', city: 'İzmir' },
].map((n) => ({ ...n, inviteCode: deriveInviteCode(n.id) }));

function deriveInviteCode(mahalleId) {
  return crypto
    .createHash('sha256')
    .update(`komsu-invite:${mahalleId}`)
    .digest('hex')
    .slice(0, 6)
    .toUpperCase();
}

function listNeighborhoods() {
  return NEIGHBORHOODS.map(({ inviteCode, ...pub }) => pub);
}

function getNeighborhood(id) {
  return NEIGHBORHOODS.find((n) => n.id === id) || null;
}

function verifyInvite(mahalleId, inviteCode) {
  const neighborhood = getNeighborhood(mahalleId);
  if (!neighborhood) {
    return { ok: false, error: 'Mahalle bulunamadı' };
  }
  const code = inviteCode != null ? String(inviteCode).trim().toUpperCase() : '';
  if (!code || neighborhood.inviteCode !== code) {
    return { ok: false, error: 'Davet kodu geçersiz' };
  }
  return { ok: true, mahalleId: neighborhood.id };
}

module.exports = {
  listNeighborhoods,
  getNeighborhood,
  verifyInvite,
  deriveInviteCode,
  NEIGHBORHOODS,
};