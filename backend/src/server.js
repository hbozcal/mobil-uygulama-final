/**
 * KomşuKapısı sync hub + mobil REST API (/v1)
 */
const express = require('express');
const cors = require('cors');
const { getMahalleSnap, getMahalleCount } = require('./store');
const syncService = require('./services/syncService');
const v1Router = require('./routes/v1');

const PORT = Number(process.env.PORT || 8787);

/** @type {Record<string, Set<import('http').ServerResponse>>} */
const sseClients = {};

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

syncService.setBroadcast(broadcast);

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));

  app.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'komsukapisi-sync',
      mahalleCount: getMahalleCount(),
      api: 'v1',
    });
  });

  app.get('/mahalle/:id', (req, res) => {
    const snap = getMahalleSnap(req.params.id) || null;
    res.json(snap);
  });

  app.put('/mahalle/:id', (req, res) => {
    try {
      const merged = syncService.pushSnapshot(req.params.id, req.body);
      res.json(merged);
    } catch (e) {
      res.status(400).json({ error: e instanceof Error ? e.message : 'merge hatası' });
    }
  });

  app.get('/mahalle/:id/events', (req, res) => {
    const id = req.params.id;
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.flushHeaders?.();

    if (!sseClients[id]) sseClients[id] = new Set();
    sseClients[id].add(res);

    const current = getMahalleSnap(id);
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

  app.use('/v1', v1Router);

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KomşuKapısı API http://0.0.0.0:${PORT}`);
    console.log(`Health: GET /health`);
    console.log(`Legacy snapshot: GET|PUT /mahalle/:id`);
    console.log(`Realtime: GET /mahalle/:id/events (SSE)`);
    console.log(`Mobile REST: /v1/*`);
  });
}

module.exports = { createApp, PORT };