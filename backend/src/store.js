const fs = require('fs');
const path = require('path');
const db = require('./db');

const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'mahalle-store.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
db.init(DATA_DIR);

/** @type {{ mahalle: Record<string, object>, sessions: Record<string, object>, reports: object[], blocks: object[] }} */
let store = { mahalle: {}, sessions: {}, reports: [], blocks: [] };

function isSnapshot(val) {
  return (
    val &&
    typeof val === 'object' &&
    typeof val.mahalleId === 'string' &&
    Array.isArray(val.listings) &&
    Array.isArray(val.responses)
  );
}

function emptyMeta() {
  return {
    reports: [],
    blocks: [],
  };
}

function migrateRaw(raw) {
  if (!raw || typeof raw !== 'object') {
    return { mahalle: {}, sessions: {}, ...emptyMeta() };
  }
  const reports = Array.isArray(raw.reports) ? raw.reports : [];
  const blocks = Array.isArray(raw.blocks) ? raw.blocks : [];
  if (raw.mahalle && typeof raw.mahalle === 'object' && !isSnapshot(raw.mahalle)) {
    return {
      mahalle: raw.mahalle,
      sessions:
        raw.sessions && typeof raw.sessions === 'object' ? raw.sessions : {},
      reports,
      blocks,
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
    return { mahalle, sessions, reports, blocks };
  }
  return { mahalle: {}, sessions: {}, reports, blocks };
}

let migratedOnLoad = false;
let importedFromJson = false;

function loadStore() {
  try {
    if (!db.isEmpty()) {
      store = db.loadAll();
      return;
    }

    if (fs.existsSync(STORE_FILE)) {
      const raw = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
      const hadNewShape = !!(raw.mahalle && typeof raw.mahalle === 'object');
      store = migrateRaw(raw);
      if (!hadNewShape && Object.keys(store.mahalle).length > 0) {
        migratedOnLoad = true;
      }
      importedFromJson = true;
      saveStore();
      db.setMeta('imported_from_json', new Date().toISOString());
      return;
    }

    store = { mahalle: {}, sessions: {}, reports: [], blocks: [] };
  } catch {
    store = { mahalle: {}, sessions: {}, reports: [], blocks: [] };
  }
}

function saveStore() {
  db.saveAll(store);
  try {
    fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
  } catch {
    /* JSON yedek isteğe bağlı; SQLite birincil */
  }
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

function findSessionByToken(token) {
  if (!token || typeof token !== 'string') return null;
  for (const session of Object.values(store.sessions)) {
    if (session.token === token) return session;
  }
  return null;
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

function addReport(report) {
  store.reports.push(report);
  saveStore();
  return report;
}

function listBlocksForUser(blockerUid) {
  return store.blocks.filter((b) => b.blockerUid === blockerUid);
}

function findBlock(blockerUid, blockedUid) {
  return (
    store.blocks.find(
      (b) => b.blockerUid === blockerUid && b.blockedUid === blockedUid,
    ) || null
  );
}

function addBlock(block) {
  if (findBlock(block.blockerUid, block.blockedUid)) {
    return findBlock(block.blockerUid, block.blockedUid);
  }
  store.blocks.push(block);
  saveStore();
  return block;
}

function removeBlock(blockerUid, blockedUid) {
  const before = store.blocks.length;
  store.blocks = store.blocks.filter(
    (b) => !(b.blockerUid === blockerUid && b.blockedUid === blockedUid),
  );
  if (store.blocks.length !== before) {
    saveStore();
    return true;
  }
  return false;
}

function isBlockedBetween(uidA, uidB) {
  if (!uidA || !uidB || uidA === uidB) return false;
  return (
    findBlock(uidA, uidB) !== null || findBlock(uidB, uidA) !== null
  );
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
  findSessionByToken,
  setSession,
  findListingById,
  updateMahalle,
  newId,
  addReport,
  listBlocksForUser,
  findBlock,
  addBlock,
  removeBlock,
  isBlockedBetween,
  migratedOnLoad,
  importedFromJson,
};