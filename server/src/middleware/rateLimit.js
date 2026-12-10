const rateLimit = require('express-rate-limit');
const config = require('../config');

const message = { error: 'Too many attempts. Please wait a few minutes and try again.' };

// Stops someone guessing passwords. Only failed logins count,
// so a real user logging in normally is never blocked.
const loginLimiter = rateLimit({
  windowMs: config.loginWindowMinutes * 60 * 1000,
  limit: config.loginLimit,
  skipSuccessfulRequests: true,
  standardHeaders: true,
  legacyHeaders: false,
  message,
});

// Stops one address creating accounts in bulk.
const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: config.registerLimit,
  standardHeaders: true,
  legacyHeaders: false,
  message,
});

module.exports = { loginLimiter, registerLimiter };
