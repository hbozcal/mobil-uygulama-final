const { normalizeStatus, mergeStatus } = require('../merge');
const { findListingById, updateMahalle, newId } = require('../store');
const { notifyMahalle } = require('./syncService');
const { isBlockedBetween } = require('./blocksService');

function listByListing(listingId) {
  const found = findListingById(listingId);
  if (!found) return null;
  return (found.snap.responses || [])
    .filter((r) => r.listingId === listingId)
    .sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0));
}

function createResponse(listingId, body, session) {
  const { id: clientId, message, kind } = body;
  if (!message) {
    throw new Error('message gerekli');
  }
  if (!session?.uid) {
    throw new Error('Oturum gerekli');
  }
  const fromUserId = session.uid;
  const fromUserName = session.displayName?.trim() || 'Komşu';

  const found = findListingById(listingId);
  if (!found) return null;

  const listingStatus = normalizeStatus(found.listing.status);
  if (listingStatus === 'withdrawn') {
    throw new Error('Geri çekilmiş ilana yanıt verilemez');
  }

  const authorId = found.listing.authorId;
  if (authorId && isBlockedBetween(authorId, fromUserId)) {
    throw Object.assign(new Error('engellendi'), { httpStatus: 403 });
  }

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

function acceptResponseByOwner(listingId, responseId, session, options = {}) {
  const { complete = false } = options;
  if (!session?.uid) {
    throw Object.assign(new Error('Oturum gerekli'), { httpStatus: 400 });
  }

  const found = findListingById(listingId);
  if (!found) return null;

  if (found.listing.authorId !== session.uid) {
    throw Object.assign(new Error('Yalnızca ilan sahibi yanıtı kabul edebilir.'), {
      httpStatus: 403,
    });
  }

  const listingStatus = normalizeStatus(found.listing.status);
  if (listingStatus === 'completed' || listingStatus === 'withdrawn') {
    throw Object.assign(new Error('Bu ilana artık kabul yapılamaz.'), { httpStatus: 400 });
  }

  const response = (found.snap.responses || []).find(
    (r) => r.id === responseId && r.listingId === listingId,
  );
  if (!response) {
    return { missing: 'response' };
  }

  const now = Date.now();
  const updatedResponse = {
    ...response,
    kind: complete ? 'complete' : 'accept',
    updatedAt: now,
  };

  let nextStatus = mergeStatus(listingStatus, 'responded');
  if (complete) {
    nextStatus = mergeStatus(nextStatus, 'completed');
  }

  const updatedListing = {
    ...found.listing,
    status: nextStatus,
    updatedAt: now,
  };

  updateMahalle(found.mahalleId, (snap) => {
    snap.responses = snap.responses.map((r) =>
      r.id === responseId ? updatedResponse : r,
    );
    snap.listings = snap.listings.map((l) => (l.id === listingId ? updatedListing : l));
    return snap;
  });
  notifyMahalle(found.mahalleId);

  return {
    response: updatedResponse,
    listing: { ...updatedListing, status: nextStatus },
  };
}

module.exports = { listByListing, createResponse, acceptResponseByOwner };