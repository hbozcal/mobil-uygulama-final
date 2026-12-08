/**
 * KomşuKapısı sync hub + mobil REST API (/v1)
 */
const fs = require('fs');
const express = require('express');
const cors = require('cors');
const { getMahalleSnap, getMahalleCount } = require('./store');
const { resolveUploadPath } = require('./services/mediaService');
const syncService = require('./services/syncService');
const v1Router = require('./routes/v1');
const { broadcastMahalle, handleMahalleEvents } = require('./sse');
const logger = require('./lib/logger');
const metrics = require('./lib/metrics');
const { requestLogMiddleware } = require('./middleware/requestLog');

const PORT = Number(process.env.PORT || 8787);

syncService.setBroadcast(broadcastMahalle);

function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '2mb' }));
  app.use(requestLogMiddleware);

  app.get('/media/:fileId', (req, res) => {
    const filePath = resolveUploadPath(req.params.fileId);
    if (!filePath || !fs.existsSync(filePath)) {
      res.status(404).json({ error: 'Dosya bulunamadı' });
      return;
    }
    res.sendFile(filePath);
  });

  app.get('/health', (_req, res) => {
    res.json({
      ok: true,
      service: 'komsukapisi-sync',
      mahalleCount: getMahalleCount(),
      api: 'v1',
    });
  });

  app.get('/metrics', (_req, res) => {
    res.json(metrics.snapshot());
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

  const sseGetSnap = (id) => getMahalleSnap(id);
  app.get('/mahalle/:id/events', (req, res) => {
    handleMahalleEvents(req, res, sseGetSnap);
  });

  app.use('/v1', v1Router);

  app.use((err, req, res, _next) => {
    const path = (req.originalUrl || req.url || '').split('?')[0];
    logger.error('unhandled_route_error', {
      method: req.method,
      path,
      message: err instanceof Error ? err.message : String(err),
    });
    if (res.headersSent) return;
    res.status(500).json({ error: 'Sunucu hatası' });
  });

  return app;
}

if (require.main === module) {
  const app = createApp();
  app.listen(PORT, '0.0.0.0', () => {
    logger.info('server_listen', {
      host: '0.0.0.0',
      port: PORT,
      health: '/health',
      metrics: '/metrics',
    });
  });
}

module.exports = { createApp, PORT };