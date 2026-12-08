const logger = require('../lib/logger');
const metrics = require('../lib/metrics');

const SKIP_LOG_PATHS = new Set(['/health']);

function requestPath(req) {
  const raw = req.originalUrl || req.url || req.path || '';
  const q = raw.indexOf('?');
  return q === -1 ? raw : raw.slice(0, q);
}

function requestLogMiddleware(req, res, next) {
  const start = process.hrtime.bigint();
  res.on('finish', () => {
    metrics.inc('requests_total');
    metrics.incStatus(res.statusCode);
    const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
    const path = requestPath(req);
    if (!SKIP_LOG_PATHS.has(path)) {
      logger.info('request', {
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      });
    }
  });
  next();
}

module.exports = { requestLogMiddleware, requestPath };