/**
 * KomşuKapısı sync hub
 * PUT body istemci snapshot → sunucu mergeSnapshots → tek doğru sonuç.
 * SSE: /mahalle/:id/events — yenilemeden yansıma.
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const cors = require('cors');
const { mergeSnapshots } = require('./merge');

const PORT = Number(process.env.PORT || 8787);
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '..', 'data');
const STORE_FILE = path.join(DATA_DIR, 'mahalle-store.json');

fs.mkdirSync(DATA_DIR, { recursive: true });

/** @type {Record<string, object>} */
let store = {};
/** @type {Record<string, Set<import('http').ServerResponse>>} */
const sseClients = {};

function loadStore() {
  try {
    if (fs.existsSync(STORE_FILE)) {
      store = JSON.parse(fs.readFileSync(STORE_FILE, 'utf8'));
    }
  } catch {
    store = {};
  }
}

function saveStore() {
  fs.writeFileSync(STORE_FILE, JSON.stringify(store, null, 2), 'utf8');
}

function emptySnap(mahalleId) {
  return { mahalleId, listings: [], responses: [], revisedAt: Date.now() };
}

function broadcast(mahalleId, snap) {
  const clients = sseClients[mahalleId];
  if (!clients || clients.size === 0) return;
  const payload = `data: ${JSON.stringify(snap)}\n\n`;
  for (const res of clients) {
    try {
      res.write(payload);
    } catch {
      clients.delete(res);
    }
  }
}

loadStore();

const app = express();
app.use(cors());
app.use(express.json({ limit: '2mb' }));

app.get('/health', (_req, res) => {
  res.json({ ok: true, service: 'komsukapisi-sync', mahalleCount: Object.keys(store).length });
});

app.get('/mahalle/:id', (req, res) => {
  const id = req.params.id;
  const snap = store[id] || null;
  res.json(snap);
});

/**
 * İstemci lokal snapshot gönderir; sunucu mevcut ile birleştirir (çakışma çözümü).
 * Dönen gövde her zaman tek doğru sonuçtur.
 */
app.put('/mahalle/:id', (req, res) => {
  const id = req.params.id;
  const incoming = req.body;
  if (!incoming || typeof incoming !== 'object') {
    res.status(400).json({ error: 'Geçersiz gövde' });
    return;
  }
  if (incoming.mahalleId && incoming.mahalleId !== id) {
    res.status(400).json({ error: 'mahalleId uyuşmazlığı' });
    return;
  }

  const local = store[id] || emptySnap(id);
  const candidate = {
    mahalleId: id,
    listings: Array.isArray(incoming.listings) ? incoming.listings : [],
    responses: Array.isArray(incoming.responses) ? incoming.responses : [],
    revisedAt: Number(incoming.revisedAt) || Date.now(),
  };

  let merged;
  try {
    merged = mergeSnapshots(local, candidate);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'merge hatası' });
    return;
  }

  store[id] = merged;
  saveStore();
  broadcast(id, merged);
  res.json(merged);
});

/** Server-Sent Events — uygulamayı yenilemeden yansıma. */
app.get('/mahalle/:id/events', (req, res) => {
  const id = req.params.id;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (!sseClients[id]) sseClients[id] = new Set();
  sseClients[id].add(res);

  const current = store[id];
  if (current) {
    res.write(`data: ${JSON.stringify(current)}\n\n`);
  } else {
    res.write(`: connected\n\n`);
  }

  const ping = setInterval(() => {
    try {
      res.write(`: ping\n\n`);
    } catch {
      clearInterval(ping);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(ping);
    sseClients[id]?.delete(res);
  });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`KomşuKapısı sync hub http://0.0.0.0:${PORT}`);
  console.log(`Health: GET /health`);
  console.log(`Snapshot: GET|PUT /mahalle/:id`);
  console.log(`Realtime: GET /mahalle/:id/events (SSE)`);
});
