const express = require('express');
const multer = require('multer');
const sessionService = require('../services/sessionService');
const neighborhoodService = require('../services/neighborhoodService');
const listingsService = require('../services/listingsService');
const responsesService = require('../services/responsesService');
const syncService = require('../services/syncService');
const mediaService = require('../services/mediaService');
const reportsService = require('../services/reportsService');
const blocksService = require('../services/blocksService');
const { getSession, getMahalleSnap } = require('../store');
const { requireAuth } = require('../middleware/requireAuth');
const { optionalAuth } = require('../middleware/optionalAuth');
const { v1GeneralLimiter, v1StrictLimiter } = require('../middleware/rateLimit');
const { handleMahalleEvents } = require('../sse');
const logger = require('../lib/logger');
const metrics = require('../lib/metrics');

const router = express.Router();
router.use(v1GeneralLimiter);
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 },
});

function serviceErrorStatus(err, fallback = 400) {
  if (err && typeof err.httpStatus === 'number') return err.httpStatus;
  return fallback;
}

router.post('/session', (req, res) => {
  try {
    const session = sessionService.createSession(req.body || {});
    res.status(201).json(session);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'Hata' });
  }
});

router.patch('/session/:uid', requireAuth, (req, res) => {
  if (req.params.uid !== req.session.uid) {
    res.status(403).json({ error: 'Oturum eşleşmiyor' });
    return;
  }
  const session = sessionService.patchSession(req.params.uid, req.body || {});
  if (!session) {
    res.status(404).json({ error: 'Oturum bulunamadı' });
    return;
  }
  res.json(session);
});

router.get('/session/:uid', (req, res) => {
  const session = getSession(req.params.uid);
  if (!session) {
    res.status(404).json({ error: 'Oturum bulunamadı' });
    return;
  }
  res.json(sessionService.sessionPublicPayload(session));
});

router.get('/neighborhoods', (_req, res) => {
  res.json(neighborhoodService.listNeighborhoods());
});

router.post('/neighborhoods/verify', optionalAuth, (req, res) => {
  const { mahalleId, inviteCode } = req.body || {};
  if (!mahalleId) {
    res.status(400).json({ error: 'mahalleId gerekli' });
    return;
  }
  const result = neighborhoodService.verifyInvite(mahalleId, inviteCode);
  if (!result.ok) {
    res.status(400).json({ error: result.error || 'Davet kodu geçersiz' });
    return;
  }
  if (req.session?.uid) {
    const session = sessionService.applyMahalleVerification(
      req.session.uid,
      result.mahalleId,
    );
    res.json({ ok: true, mahalleId: result.mahalleId, session });
    return;
  }
  res.json({ ok: true, mahalleId: result.mahalleId });
});

router.post('/reports', v1StrictLimiter, requireAuth, (req, res) => {
  try {
    const report = reportsService.createReport(req.body || {}, req.session);
    metrics.inc('reports_created');
    res.status(201).json(report);
  } catch (e) {
    res.status(serviceErrorStatus(e, 400)).json({
      error: e instanceof Error ? e.message : 'Hata',
    });
  }
});

router.post('/blocks', requireAuth, (req, res) => {
  try {
    const blockedUid = req.body?.blockedUid;
    const block = blocksService.blockUser(req.session.uid, blockedUid);
    res.status(201).json(block);
  } catch (e) {
    res.status(serviceErrorStatus(e, 400)).json({
      error: e instanceof Error ? e.message : 'Hata',
    });
  }
});

router.delete('/blocks/:blockedUid', requireAuth, (req, res) => {
  blocksService.unblockUser(req.session.uid, req.params.blockedUid);
  res.json({ ok: true });
});

router.get('/blocks', requireAuth, (req, res) => {
  res.json(blocksService.listBlockedUids(req.session.uid));
});

router.put('/session/:uid/push-token', requireAuth, (req, res) => {
  if (req.params.uid !== req.session.uid) {
    res.status(403).json({ error: 'Oturum eşleşmiyor' });
    return;
  }
  try {
    const session = sessionService.setPushToken(req.params.uid, req.body || {});
    if (!session) {
      res.status(404).json({ error: 'Oturum bulunamadı' });
      return;
    }
    res.json(session);
  } catch (e) {
    res.status(serviceErrorStatus(e, 400)).json({
      error: e instanceof Error ? e.message : 'Hata',
    });
  }
});

router.delete('/session/:uid/push-token', requireAuth, (req, res) => {
  if (req.params.uid !== req.session.uid) {
    res.status(403).json({ error: 'Oturum eşleşmiyor' });
    return;
  }
  const session = sessionService.clearPushToken(req.params.uid);
  if (!session) {
    res.status(404).json({ error: 'Oturum bulunamadı' });
    return;
  }
  res.json(session);
});

router.post('/media', requireAuth, upload.single('file'), (req, res) => {
  try {
    const result = mediaService.saveUpload(req.file);
    logger.info('media_upload', { fileId: result.id });
    res.status(201).json(result);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'Hata' });
  }
});

// Engel listesi istemcide filtrelenir (GET mahalle auth gerektirmez).
router.get('/mahalle/:id/listings', (req, res) => {
  const result = listingsService.listByMahalle(req.params.id, {
    status: req.query.status,
    type: req.query.type,
    q: req.query.q,
    limit: req.query.limit,
    offset: req.query.offset,
    cells: req.query.cells,
  });
  res.json(result);
});

router.get('/mahalle/:id/events', (req, res) => {
  handleMahalleEvents(req, res, (id) => getMahalleSnap(id));
});

router.post('/mahalle/:id/listings', v1StrictLimiter, requireAuth, (req, res) => {
  try {
    const listing = listingsService.createListing(
      req.params.id,
      req.body || {},
      req.session,
    );
    metrics.inc('listings_created');
    res.status(201).json(listing);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'Hata' });
  }
});

router.get('/listings/:id', (req, res) => {
  const listing = listingsService.getListing(req.params.id);
  if (!listing) {
    res.status(404).json({ error: 'İlan bulunamadı' });
    return;
  }
  res.json(listing);
});

router.patch('/listings/:id', requireAuth, (req, res) => {
  try {
    const listing = listingsService.patchListing(
      req.params.id,
      req.body || {},
      req.session,
    );
    if (!listing) {
      res.status(404).json({ error: 'İlan bulunamadı' });
      return;
    }
    res.json(listing);
  } catch (e) {
    res.status(serviceErrorStatus(e, 403)).json({
      error: e instanceof Error ? e.message : 'Hata',
    });
  }
});

router.delete('/listings/:id', requireAuth, (req, res) => {
  try {
    const listing = listingsService.withdrawListing(req.params.id, req.session);
    if (!listing) {
      res.status(404).json({ error: 'İlan bulunamadı' });
      return;
    }
    res.json(listing);
  } catch (e) {
    res.status(serviceErrorStatus(e, 403)).json({
      error: e instanceof Error ? e.message : 'Hata',
    });
  }
});

router.get('/listings/:id/responses', (req, res) => {
  const items = responsesService.listByListing(req.params.id);
  if (items === null) {
    res.status(404).json({ error: 'İlan bulunamadı' });
    return;
  }
  res.json(items);
});

router.post('/listings/:id/responses', v1StrictLimiter, requireAuth, (req, res) => {
  try {
    const result = responsesService.createResponse(
      req.params.id,
      req.body || {},
      req.session,
    );
    if (!result) {
      res.status(404).json({ error: 'İlan bulunamadı' });
      return;
    }
    metrics.inc('responses_created');
    res.status(201).json(result);
  } catch (e) {
    res.status(serviceErrorStatus(e, 400)).json({
      error: e instanceof Error ? e.message : 'Hata',
    });
  }
});

router.post(
  '/listings/:id/responses/:responseId/accept',
  requireAuth,
  (req, res) => {
    try {
      const result = responsesService.acceptResponseByOwner(
        req.params.id,
        req.params.responseId,
        req.session,
        req.body || {},
      );
      if (!result) {
        res.status(404).json({ error: 'İlan bulunamadı' });
        return;
      }
      if (result.missing === 'response') {
        res.status(404).json({ error: 'Yanıt bulunamadı' });
        return;
      }
      res.json(result);
    } catch (e) {
      res.status(serviceErrorStatus(e, 400)).json({
        error: e instanceof Error ? e.message : 'Hata',
      });
    }
  },
);

router.get('/mahalle/:id/snapshot', (req, res) => {
  const snap = syncService.pullSnapshot(req.params.id);
  res.json(snap);
});

router.put('/mahalle/:id/snapshot', requireAuth, (req, res) => {
  try {
    const merged = syncService.pushSnapshot(req.params.id, req.body);
    res.json(merged);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'merge hatası' });
  }
});

module.exports = router;