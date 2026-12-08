const metrics = require('./lib/metrics');

/** @type {Record<string, Set<import('http').ServerResponse>>} */
const sseClients = {};

function getSseClientCount() {
  let n = 0;
  for (const clients of Object.values(sseClients)) {
    if (clients) n += clients.size;
  }
  return n;
}

function refreshSseMetric() {
  metrics.setSseClients(getSseClientCount());
}

/**
 * @param {string} mahalleId
 * @param {object} snap
 */
function broadcastMahalle(mahalleId, snap) {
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

/**
 * @param {import('express').Request} req
 * @param {import('express').Response} res
 * @param {() => object | null} getSnap
 */
function handleMahalleEvents(req, res, getSnap) {
  const id = req.params.id;
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();

  if (!sseClients[id]) sseClients[id] = new Set();
  sseClients[id].add(res);
  refreshSseMetric();

  const current = getSnap(id);
  if (current) {
    res.write(`data: ${JSON.stringify(current)}\n\n`);
  } else {
    res.write(': connected\n\n');
  }

  const ping = setInterval(() => {
    try {
      res.write(': ping\n\n');
    } catch {
      clearInterval(ping);
    }
  }, 25000);

  req.on('close', () => {
    clearInterval(ping);
    sseClients[id]?.delete(res);
    refreshSseMetric();
  });
}

module.exports = { sseClients, broadcastMahalle, handleMahalleEvents, getSseClientCount };