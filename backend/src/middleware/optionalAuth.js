const { findSessionByToken } = require('../store');
const { parseBearerToken } = require('./requireAuth');

function optionalAuth(req, _res, next) {
  const token = parseBearerToken(req);
  if (token) {
    const session = findSessionByToken(token);
    if (session) {
      req.session = {
        uid: session.uid,
        displayName: session.displayName,
        mahalleId: session.mahalleId,
      };
      req.authToken = token;
    }
  }
  next();
}

module.exports = { optionalAuth };