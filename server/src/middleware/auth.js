const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/HttpError');

// Reads the login cookie and sets req.userId.
// The cookie is httpOnly, so JavaScript in the page can never read the token.
function requireAuth(req, res, next) {
  const token = req.cookies?.[config.cookieName];
  if (!token) throw new HttpError(401, 'Please log in.');

  try {
    req.userId = jwt.verify(token, config.jwtSecret).userId;
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  next();
}

module.exports = requireAuth;
