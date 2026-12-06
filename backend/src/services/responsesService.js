const { normalizeStatus, mergeStatus } = require('../merge');
const { findListingById, updateMahalle, newId } = require('../store');
const { notifyMahalle } = require('./syncService');

function listByListing(listingId) {
  const found = findListingById(listingId);
  if (!found) return null;
  return (found.snap.responses || [])
    .filter((r) => r.listingId === listingId)
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

function createResponse(listingId, body) {
  const { id: clientId, fromUserId, fromUserName, message, kind } = body;
  if (!fromUserId || !fromUserName || !message) {
    throw new Error('fromUserId, fromUserName, message gerekli');
  }

  const found = findListingById(listingId);
  if (!found) return null;

  const now = Date.now();
  const response = {
    id: clientId ? String(clientId) : newId('rsp'),
    listingId,
    fromUserId: String(fromUserId),
    fromUserName: String(fromUserName).trim(),
    message: String(message).trim(),
    kind: kind === 'accept' || kind === 'complete' ? kind : 'reply',
    createdAt: now,
    updatedAt: now,
  };

  const currentStatus = normalizeStatus(found.listing.status);
  const bumpedStatus = mergeStatus(currentStatus, 'responded');

  updateMahalle(found.mahalleId, (snap) => {
    snap.responses.push(response);
    if (bumpedStatus !== currentStatus) {
      snap.listings = snap.listings.map((l) =>
        l.id === listingId
          ? { ...l, status: bumpedStatus, updatedAt: now }
          : l,
      );
    }
    return snap;
  });
  notifyMahalle(found.mahalleId);

  const listing =
    bumpedStatus !== currentStatus
      ? { ...found.listing, status: bumpedStatus, updatedAt: now }
      : found.listing;

  return { response, listing };
}

module.exports = { listByListing, createResponse };