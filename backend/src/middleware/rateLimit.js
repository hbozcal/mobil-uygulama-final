const rateLimit = require('express-rate-limit');
const logger = require('../lib/logger');
const metrics = require('../lib/metrics');

function skipRateLimit() {
  return (
    process.env.DISABLE_RATE_LIMIT === '1' ||
    process.env.VITEST === 'true' ||
    process.env.NODE_ENV === 'test'
  );
}

function limiter(maxPerMinute) {
  return rateLimit({
    windowMs: 60 * 1000,
    max: maxPerMinute,
    standardHeaders: true,
    legacyHeaders: false,
    skip: skipRateLimit,
    handler: (req, res, _next, options) => {
      metrics.inc('rate_limited');
      const path = (req.originalUrl || req.url || '').split('?')[0];
      logger.warn('rate_limited', { method: req.method, path, status: 429 });
      const retryAfter = Math.ceil(options.windowMs / 1000);
      res.setHeader('Retry-After', String(retryAfter));
      res.status(429).json({ error: 'çok fazla istek' });
    },
  });
}

const v1GeneralLimiter = limiter(60);
const v1StrictLimiter = limiter(20);

module.exports = { v1GeneralLimiter, v1StrictLimiter };