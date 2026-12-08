const {
  addBlock,
  removeBlock,
  listBlocksForUser,
  isBlockedBetween,
} = require('../store');

function blockUser(blockerUid, blockedUid) {
  if (!blockerUid || !blockedUid) {
    throw Object.assign(new Error('blockedUid gerekli'), { httpStatus: 400 });
  }
  if (blockerUid === blockedUid) {
    throw Object.assign(new Error('Kendinizi engelleyemezsiniz'), { httpStatus: 400 });
  }
  const createdAt = Date.now();
  return addBlock({ blockerUid, blockedUid, createdAt });
}

function unblockUser(blockerUid, blockedUid) {
  removeBlock(blockerUid, blockedUid);
  return { ok: true };
}

function listBlockedUids(blockerUid) {
  return listBlocksForUser(blockerUid).map((b) => ({
    blockedUid: b.blockedUid,
    createdAt: b.createdAt,
  }));
}

module.exports = {
  blockUser,
  unblockUser,
  listBlockedUids,
  isBlockedBetween,
};