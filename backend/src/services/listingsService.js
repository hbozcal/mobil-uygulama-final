const { normalizeStatus, mergeStatus } = require('../merge');
const {
  getMahalleSnap,
  emptySnap,
  findListingById,
  updateMahalle,
  newId,
} = require('../store');
const { notifyMahalle } = require('./syncService');

function isVisibleInFeed(status) {
  return normalizeStatus(status) !== 'withdrawn';
}

function parseBoundedInt(value, fallback, max) {
  const n = Number.parseInt(String(value ?? ''), 10);
  if (Number.isNaN(n) || n < 0) return fallback;
  return Math.min(n, max);
}

function matchesSearch(listing, q) {
  if (!q) return true;
  const needle = String(q).toLowerCase();
  const fields = [listing.title, listing.description, listing.authorName];
  return fields.some((f) => f && String(f).toLowerCase().includes(needle));
}

function applyStatusFilter(items, statusFilter) {
  if (!statusFilter) {
    return items.filter((l) => isVisibleInFeed(l.status));
  }

  const filter = String(statusFilter).toLowerCase();
  if (filter === 'withdrawn') {
    return items.filter((l) => l.status === 'withdrawn');
  }
  if (filter === 'active') {
    return items.filter((l) => l.status === 'open' || l.status === 'responded');
  }
  if (filter === 'open' || filter === 'responded' || filter === 'completed') {
    return items.filter((l) => l.status === filter);
  }
  return items.filter((l) => isVisibleInFeed(l.status));
}

function parseCellsParam(raw) {
  if (raw == null || raw === '') return null;
  const list = String(raw)
    .split(',')
    .map((c) => c.trim())
    .filter(Boolean)
    .slice(0, 120);
  return list.length ? list : null;
}

/**
 * H3 hücre filtresi: h3Index olan ilanlar cells kümesinde olmalı;
 * h3Index yoksa (eski kayıt) mahalle kapsamında tutulur.
 */
function applyCellsFilter(items, cells) {
  if (!cells || cells.length === 0) return items;
  const set = new Set(cells);
  return items.filter((l) => {
    const cell = l.h3Index ? String(l.h3Index).trim() : '';
    if (!cell) return true;
    return set.has(cell);
  });
}

/**
 * @param {string} mahalleId
 * @param {{ status?: string, type?: string, q?: string, limit?: number, offset?: number, cells?: string }} opts
 */
function listByMahalle(mahalleId, opts = {}) {
  const limit = parseBoundedInt(opts.limit, 20, 50);
  const offset = parseBoundedInt(opts.offset, 0, Number.MAX_SAFE_INTEGER);

  const snap = getMahalleSnap(mahalleId) || emptySnap(mahalleId);
  let items = (snap.listings || []).map((l) => ({
    ...l,
    status: normalizeStatus(l.status),
  }));

  items = applyStatusFilter(items, opts.status);

  const typeFilter = opts.type ? String(opts.type).toLowerCase() : '';
  if (typeFilter === 'need' || typeFilter === 'offer') {
    items = items.filter((l) => l.type === typeFilter);
  }

  if (opts.q) {
    items = items.filter((l) => matchesSearch(l, opts.q));
  }

  items = applyCellsFilter(items, parseCellsParam(opts.cells));

  items.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));

  const total = items.length;
  const page = items.slice(offset, offset + limit);

  return { items: page, total, limit, offset };
}

function getListing(listingId) {
  const found = findListingById(listingId);
  if (!found) return null;
  return { ...found.listing, status: normalizeStatus(found.listing.status) };
}

function assertOwner(listing, session) {
  if (!session?.uid) {
    throw Object.assign(new Error('Oturum gerekli'), { httpStatus: 400 });
  }
  if (listing.authorId !== session.uid) {
    throw Object.assign(new Error('Yalnızca ilan sahibi bu işlemi yapabilir.'), {
      httpStatus: 403,
    });
  }
}

function assertEditableStatus(status) {
  const s = normalizeStatus(status);
  if (s === 'completed') {
    throw Object.assign(new Error('Tamamlanmış ilan düzenlenemez.'), { httpStatus: 400 });
  }
  if (s === 'withdrawn') {
    throw Object.assign(new Error('Geri çekilmiş ilan düzenlenemez.'), { httpStatus: 400 });
  }
}

function createListing(mahalleId, body, session) {
  const { id: clientId, type, title, description, imageUri, h3Index, visibilityRadiusMeters } =
    body;
  if (!type || !title || !description) {
    throw new Error('type, title, description gerekli');
  }
  if (!session?.uid) {
    throw new Error('Oturum gerekli');
  }
  const authorId = session.uid;
  const authorName = session.displayName?.trim() || 'Komşu';
  if (type !== 'need' && type !== 'offer') {
    throw new Error('type need veya offer olmalı');
  }

  // Aynı client id tekrar gelirse (outbox retry) ikinci kopya açma.
  if (clientId) {
    const existing = findListingById(String(clientId));
    if (existing) return existing.listing;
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
  if (h3Index != null && String(h3Index).trim()) {
    listing.h3Index = String(h3Index).trim();
  }
  const radius = Number(visibilityRadiusMeters);
  if (Number.isFinite(radius) && radius > 0) {
    listing.visibilityRadiusMeters = Math.round(radius);
  }

  updateMahalle(mahalleId, (snap) => {
    snap.listings.unshift(listing);
    return snap;
  });
  notifyMahalle(mahalleId);
  return listing;
}

function patchListingStatus(listingId, { status }, session) {
  if (!status) {
    throw new Error('status gerekli');
  }
  if (!session?.uid) {
    throw new Error('Oturum gerekli');
  }
  const actorId = session.uid;
  const to = normalizeStatus(status);
  if (to === 'withdrawn') {
    throw Object.assign(new Error('Geri çekmek için DELETE kullanın.'), { httpStatus: 400 });
  }
  const found = findListingById(listingId);
  if (!found) return null;

  const current = normalizeStatus(found.listing.status);
  if (current === 'withdrawn') {
    throw Object.assign(new Error('Geri çekilmiş ilan için durum güncellenemez.'), {
      httpStatus: 400,
    });
  }

  const next = mergeStatus(current, to);

  if (to === 'completed' && found.listing.authorId !== actorId) {
    throw Object.assign(new Error('Yalnızca ilan sahibi tamamlayabilir.'), { httpStatus: 403 });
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

function patchListingFields(listingId, body, session) {
  const found = findListingById(listingId);
  if (!found) return null;

  assertOwner(found.listing, session);
  assertEditableStatus(found.listing.status);

  const { title, description, imageUri, type } = body;
  if (type !== undefined && type !== 'need' && type !== 'offer') {
    throw Object.assign(new Error('type need veya offer olmalı'), { httpStatus: 400 });
  }
  if (
    title === undefined &&
    description === undefined &&
    imageUri === undefined &&
    type === undefined
  ) {
    throw Object.assign(new Error('Düzenlenecek alan gerekli'), { httpStatus: 400 });
  }

  const now = Date.now();
  const updated = { ...found.listing, updatedAt: now };
  if (title !== undefined) updated.title = String(title).trim();
  if (description !== undefined) updated.description = String(description).trim();
  if (imageUri !== undefined) updated.imageUri = imageUri ?? null;
  if (type !== undefined) updated.type = type;

  updateMahalle(found.mahalleId, (snap) => {
    snap.listings = snap.listings.map((l) => (l.id === listingId ? updated : l));
    return snap;
  });
  notifyMahalle(found.mahalleId);
  return { ...updated, status: normalizeStatus(updated.status) };
}

/**
 * PATCH gövdesi: yalnızca `status` (Faz 1) veya sahip tarafından alan güncellemesi (Faz 2).
 */
function patchListing(listingId, body, session) {
  const payload = body || {};
  const hasStatus = payload.status !== undefined;
  const hasFields =
    payload.title !== undefined ||
    payload.description !== undefined ||
    payload.imageUri !== undefined ||
    payload.type !== undefined;

  if (!hasStatus && !hasFields) {
    throw Object.assign(new Error('status veya düzenlenecek alan gerekli'), { httpStatus: 400 });
  }

  if (hasFields && hasStatus) {
    const edited = patchListingFields(listingId, payload, session);
    if (!edited) return null;
    return patchListingStatus(listingId, { status: payload.status }, session);
  }

  if (hasFields) {
    return patchListingFields(listingId, payload, session);
  }

  return patchListingStatus(listingId, payload, session);
}

/** Soft-delete: status `withdrawn` — snapshot'ta kalır, açık listelerde görünmez. */
function withdrawListing(listingId, session) {
  const found = findListingById(listingId);
  if (!found) return null;

  assertOwner(found.listing, session);

  const current = normalizeStatus(found.listing.status);
  if (current === 'withdrawn') {
    return { ...found.listing, status: 'withdrawn' };
  }

  const now = Date.now();
  const updated = { ...found.listing, status: 'withdrawn', updatedAt: now };

  updateMahalle(found.mahalleId, (snap) => {
    snap.listings = snap.listings.map((l) => (l.id === listingId ? updated : l));
    return snap;
  });
  notifyMahalle(found.mahalleId);
  return { ...updated, status: 'withdrawn' };
}

module.exports = {
  listByMahalle,
  getListing,
  createListing,
  patchListingStatus,
  patchListing,
  withdrawListing,
};