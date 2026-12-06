const express = require('express');
const sessionService = require('../services/sessionService');
const neighborhoodService = require('../services/neighborhoodService');
const listingsService = require('../services/listingsService');
const responsesService = require('../services/responsesService');
const syncService = require('../services/syncService');
const { getSession } = require('../store');

const router = express.Router();

router.post('/session', (req, res) => {
  try {
    const session = sessionService.createSession(req.body || {});
    res.status(201).json(session);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'Hata' });
  }
});

router.patch('/session/:uid', (req, res) => {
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
  res.json(session);
});

router.get('/neighborhoods', (_req, res) => {
  res.json(neighborhoodService.listNeighborhoods());
});

router.get('/mahalle/:id/listings', (req, res) => {
  const items = listingsService.listByMahalle(req.params.id, req.query.status);
  res.json(items);
});

router.post('/mahalle/:id/listings', (req, res) => {
  try {
    const listing = listingsService.createListing(req.params.id, req.body || {});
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

router.patch('/listings/:id', (req, res) => {
  try {
    const listing = listingsService.patchListingStatus(req.params.id, req.body || {});
    if (!listing) {
      res.status(404).json({ error: 'İlan bulunamadı' });
      return;
    }
    res.json(listing);
  } catch (e) {
    res.status(403).json({ error: e instanceof Error ? e.message : 'Hata' });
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

router.post('/listings/:id/responses', (req, res) => {
  try {
    const result = responsesService.createResponse(req.params.id, req.body || {});
    if (!result) {
      res.status(404).json({ error: 'İlan bulunamadı' });
      return;
    }
    res.status(201).json(result);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'Hata' });
  }
});

router.get('/mahalle/:id/snapshot', (req, res) => {
  const snap = syncService.pullSnapshot(req.params.id);
  res.json(snap);
});

router.put('/mahalle/:id/snapshot', (req, res) => {
  try {
    const merged = syncService.pushSnapshot(req.params.id, req.body);
    res.json(merged);
  } catch (e) {
    res.status(400).json({ error: e instanceof Error ? e.message : 'merge hatası' });
  }
});

module.exports = router;