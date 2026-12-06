const { normalizeStatus, mergeStatus } = require('../merge');
const {
  getMahalleSnap,
  emptySnap,
  findListingById,
  updateMahalle,
  newId,
} = require('../store');
const { notifyMahalle } = require('./syncService');

function listByMahalle(mahalleId, statusFilter) {
  const snap = getMahalleSnap(mahalleId) || emptySnap(mahalleId);
  let items = (snap.listings || []).map((l) => ({
    ...l,
    status: normalizeStatus(l.status),
  }));

  if (!statusFilter) return items;

  const filter = String(statusFilter).toLowerCase();
  if (filter === 'active') {
    return items.filter((l) => l.status === 'open' || l.status === 'responded');
  }
  if (filter === 'open' || filter === 'responded' || filter === 'completed') {
    return items.filter((l) => l.status === filter);
  }
  return items;
}

function getListing(listingId) {
  const found = findListingById(listingId);
  if (!found) return null;
  return { ...found.listing, status: normalizeStatus(found.listing.status) };
}

function createListing(mahalleId, body) {
  const { id: clientId, type, title, description, authorId, authorName, imageUri } = body;
  if (!type || !title || !description || !authorId || !authorName) {
    throw new Error('type, title, description, authorId, authorName gerekli');
  }
  if (type !== 'need' && type !== 'offer') {
    throw new Error('type need veya offer olmalı');
  }

  const now = Date.now();
  const listing = {
    id: clientId ? String(clientId) : newId('lst'),
    type,
    title: String(title).trim(),
    description: String(description).trim(),
    status: 'open',
    authorId: String(authorId),
    authorName: String(authorName).trim(),
    mahalleId,
    imageUri: imageUri ?? null,
    createdAt: now,
    updatedAt: now,
  };

  updateMahalle(mahalleId, (snap) => {
    snap.listings.unshift(listing);
    return snap;
  });
  notifyMahalle(mahalleId);
  return listing;
}

function patchListingStatus(listingId, { status, actorId }) {
  if (!status || !actorId) {
    throw new Error('status ve actorId gerekli');
  }
  const to = normalizeStatus(status);
  const found = findListingById(listingId);
  if (!found) return null;

  const current = normalizeStatus(found.listing.status);
  const next = mergeStatus(current, to);

  if (to === 'completed' && found.listing.authorId !== actorId) {
    throw new Error('Yalnızca ilan sahibi tamamlayabilir.');
  }

  if (next === current) {
    return { ...found.listing, status: current };
  }

  const now = Date.now();
  const updated = { ...found.listing, status: next, updatedAt: now };

  updateMahalle(found.mahalleId, (snap) => {
    snap.listings = snap.listings.map((l) => (l.id === listingId ? updated : l));
    return snap;
  });
  notifyMahalle(found.mahalleId);
  return updated;
}

module.exports = {
  listByMahalle,
  getListing,
  createListing,
  patchListingStatus,
};