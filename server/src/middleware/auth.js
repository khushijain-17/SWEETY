const jwt = require('jsonwebtoken');
const config = require('../config');
const HttpError = require('../utils/HttpError');

// Reads "Authorization: Bearer <token>" and sets req.userId.
function requireAuth(req, res, next) {
  const [type, token] = (req.headers.authorization || '').split(' ');
  if (type !== 'Bearer' || !token) throw new HttpError(401, 'Please log in.');

  try {
    req.userId = jwt.verify(token, config.jwtSecret).userId;
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }
  next();
}

module.exports = requireAuth;
