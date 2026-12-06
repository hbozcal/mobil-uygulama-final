const fs = require('fs');
const path = require('path');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'mahalle-store.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

/** @type {{ mahalle: Record<string, object>, sessions: Record<string, object> }} */
let store = { mahalle: {}, sessions: {} };

function isSnapshot(val) {
  return (
    val &&
    typeof val === 'object' &&
    typeof val.mahalleId === 'string' &&
    Array.isArray(val.listings) &&
    Array.isArray(val.responses)
  );
}

function migrateRaw(raw) {
  if (!raw || typeof raw !== 'object') {
    return { mahalle: {}, sessions: {} };
  }
  if (raw.mahalle && typeof raw.mahalle === 'object' && !isSnapshot(raw.mahalle)) {
    return {
      mahalle: raw.mahalle,
      sessions:
        raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {},
    };
  }
  const mahalle = {};
  let sessions =
    raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {};
  for (const [key, val] of Object.entries(raw)) {
    if (key === 'sessions') continue;
    if (isSnapshot(val)) {
      mahalle[key] = val;
    }
  }
  if (Object.keys(mahalle).length > 0) {
    return { mahalle, sessions };
  }
  return { mahalle: {}, sessions };
}

let migratedOnLoad = false;

function loadStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      const hadNewShape = !!(raw.mahalle && typeof raw.mahalle === 'object');
      store = migrateRaw(raw);
      if (!hadNewShape && Object.keys(store.mahalle).length > 0) {
        migratedOnLoad = true;
        saveStore();
      }
    }
  } catch {
    store = { mahalle: {}, sessions: {} };
  }
}

function saveStore() {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function emptySnap(mahalleId) {
  return { mahalleId, listings: [], responses: [], revisedAt: Date.now() };
}

function getMahalleSnap(mahalleId) {
  return store.mahalle[mahalleId] || null;
}

function setMahalleSnap(mahalleId, snap) {
  store.mahalle[mahalleId] = snap;
  saveStore();
}

function getMahalleCount() {
  return Object.keys(store.mahalle).length;
}

function getSession(uid) {
  return store.sessions[uid] || null;
}

function setSession(session) {
  store.sessions[session.uid] = {
    ...session,
    updatedAt: session.updatedAt ?? Date.now(),
  };
  saveStore();
  return store.sessions[session.uid];
}

function findListingById(listingId) {
  for (const [mahalleId, snap] of Object.entries(store.mahalle)) {
    const listing = (snap.listings || []).find((l) => l.id === listingId);
    if (listing) {
      return { listing, mahalleId, snap };
    }
  }
  return null;
}

/**
 * @param {string} mahalleId
 * @param {(snap: object) => object} mutator
 */
function updateMahalle(mahalleId, mutator) {
  const base = store.mahalle[mahalleId] || emptySnap(mahalleId);
  const snap = {
    ...base,
    listings: [...(base.listings || [])],
    responses: [...(base.responses || [])],
  };
  const next = mutator(snap);
  next.revisedAt = Math.max(next.revisedAt || 0, Date.now());
  store.mahalle[mahalleId] = next;
  saveStore();
  return next;
}

function newId(prefix) {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
}

loadStore();

module.exports = {
  DATA_DIR,
  STORE_FILE,
  loadStore,
  saveStore,
  emptySnap,
  getMahalleSnap,
  setMahalleSnap,
  getMahalleCount,
  getSession,
  setSession,
  findListingById,
  updateMahalle,
  newId,
  migratedOnLoad,
};