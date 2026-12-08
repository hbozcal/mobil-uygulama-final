const { findSessionByToken } = require('../store');
const logger = require('../lib/logger');
const { requestPath } = require('./requestLog');

function parseBearerToken(req) {
  const header = req.headers.authorization;
  if (!header || typeof header !== 'string') return null;
  const match = /^Bearer\s+(\S+)\s*$/i.exec(header);
  return match ? match[1] : null;
}

function requireAuth(req, res, next) {
  const path = requestPath(req);
  const token = parseBearerToken(req);
  if (!token) {
    logger.warn('auth_unauthorized', { reason: 'missing_token', path, status: 401 });
    res.status(401).json({ error: 'Yetkilendirme gerekli' });
    return;
  }
  const session = findSessionByToken(token);
  if (!session) {
    logger.warn('auth_unauthorized', { reason: 'invalid_session', path, status: 401 });
    res.status(401).json({ error: 'Geçersiz oturum' });
    return;
  }
  req.session = {
    uid: session.uid,
    displayName: session.displayName,
    mahalleId: session.mahalleId,
  };
  req.authToken = token;
  next();
}

module.exports = { requireAuth, parseBearerToken };