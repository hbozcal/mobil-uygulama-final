const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

/** @type {import('better-sqlite3').Database | null} */
let db = null;
let dbFile = '';

function init(dataDir) {
  fs.mkdirSync(dataDir, { recursive: true });
  dbFile = path.join(dataDir, 'komsukapisi.sqlite');
  db = new Database(dbFile);
  db.pragma('journal_mode = WAL');
  db.exec(`
    CREATE TABLE IF NOT EXISTS mahalle (
      mahalle_id TEXT PRIMARY KEY NOT NULL,
      snapshot_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS sessions (
      uid TEXT PRIMARY KEY NOT NULL,
      session_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS reports (
      id TEXT PRIMARY KEY NOT NULL,
      report_json TEXT NOT NULL
    );
    CREATE TABLE IF NOT EXISTS blocks (
      blocker_uid TEXT NOT NULL,
      blocked_uid TEXT NOT NULL,
      block_json TEXT NOT NULL,
      PRIMARY KEY (blocker_uid, blocked_uid)
    );
    CREATE TABLE IF NOT EXISTS meta (
      key TEXT PRIMARY KEY NOT NULL,
      value TEXT NOT NULL
    );
  `);
}

function assertDb() {
  if (!db) throw new Error('Veritabanı başlatılmadı');
  return db;
}

function isEmpty() {
  const d = assertDb();
  const row = d.prepare('SELECT COUNT(*) AS c FROM mahalle').get();
  const sessions = d.prepare('SELECT COUNT(*) AS c FROM sessions').get();
  const reports = d.prepare('SELECT COUNT(*) AS c FROM reports').get();
  const blocks = d.prepare('SELECT COUNT(*) AS c FROM blocks').get();
  return (
    (row?.c || 0) === 0 &&
    (sessions?.c || 0) === 0 &&
    (reports?.c || 0) === 0 &&
    (blocks?.c || 0) === 0
  );
}

function getMeta(key) {
  const d = assertDb();
  const row = d.prepare('SELECT value FROM meta WHERE key = ?').get(key);
  return row ? row.value : null;
}

function setMeta(key, value) {
  const d = assertDb();
  d.prepare(
    'INSERT INTO meta (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
  ).run(key, value);
}

/**
 * @param {{ mahalle: Record<string, object>, sessions: Record<string, object>, reports: object[], blocks: object[] }} store
 */
function saveAll(store) {
  const d = assertDb();
  const tx = d.transaction(() => {
    d.prepare('DELETE FROM mahalle').run();
    d.prepare('DELETE FROM sessions').run();
    d.prepare('DELETE FROM reports').run();
    d.prepare('DELETE FROM blocks').run();

    const insMahalle = d.prepare(
      'INSERT INTO mahalle (mahalle_id, snapshot_json) VALUES (?, ?)',
    );
    for (const [mahalleId, snap] of Object.entries(store.mahalle || {})) {
      insMahalle.run(mahalleId, JSON.stringify(snap));
    }

    const insSession = d.prepare(
      'INSERT INTO sessions (uid, session_json) VALUES (?, ?)',
    );
    for (const [uid, session] of Object.entries(store.sessions || {})) {
      insSession.run(uid, JSON.stringify(session));
    }

    const insReport = d.prepare('INSERT INTO reports (id, report_json) VALUES (?, ?)');
    for (const report of store.reports || []) {
      insReport.run(report.id, JSON.stringify(report));
    }

    const insBlock = d.prepare(
      'INSERT INTO blocks (blocker_uid, blocked_uid, block_json) VALUES (?, ?, ?)',
    );
    for (const block of store.blocks || []) {
      insBlock.run(block.blockerUid, block.blockedUid, JSON.stringify(block));
    }
  });
  tx();
}

function loadAll() {
  const d = assertDb();
  const mahalle = {};
  for (const row of d.prepare('SELECT mahalle_id, snapshot_json FROM mahalle').iterate()) {
    try {
      mahalle[row.mahalle_id] = JSON.parse(row.snapshot_json);
    } catch {
      /* skip corrupt row */
    }
  }

  const sessions = {};
  for (const row of d.prepare('SELECT uid, session_json FROM sessions').iterate()) {
    try {
      sessions[row.uid] = JSON.parse(row.session_json);
    } catch {
      /* skip */
    }
  }

  const reports = [];
  for (const row of d.prepare('SELECT report_json FROM reports').iterate()) {
    try {
      reports.push(JSON.parse(row.report_json));
    } catch {
      /* skip */
    }
  }

  const blocks = [];
  for (const row of d.prepare('SELECT block_json FROM blocks').iterate()) {
    try {
      blocks.push(JSON.parse(row.block_json));
    } catch {
      /* skip */
    }
  }

  return { mahalle, sessions, reports, blocks };
}

module.exports = {
  init,
  isEmpty,
  loadAll,
  saveAll,
  getMeta,
  setMeta,
  getDbFile: () => dbFile,
};