const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const config = require('../config');
const HttpError = require('../utils/HttpError');
const requireAuth = require('../middleware/auth');
const { validateRegistration } = require('../utils/validation');

const router = express.Router();

const DAY_MS = 24 * 60 * 60 * 1000;

const cookieOptions = {
  httpOnly: true, // not readable from JavaScript, which limits the damage of an XSS bug
  sameSite: 'lax', // not sent with requests that come from other websites
  secure: config.cookieSecure,
  path: '/',
};

// Puts the login token in a cookie and returns the user's details.
function signIn(res, user) {
  const token = jwt.sign({ userId: user.id }, config.jwtSecret, { expiresIn: '1d' });
  res.cookie(config.cookieName, token, { ...cookieOptions, maxAge: DAY_MS });
  return { user: { id: user.id, name: user.name, email: user.email } };
}

router.post('/register', async (req, res) => {
  const { name, email, password } = validateRegistration(req.body);
  const passwordHash = await bcrypt.hash(password, 10);

  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO NOTHING
     RETURNING id, name, email`,
    [name, email, passwordHash]
  );
  if (!rows[0]) throw new HttpError(409, 'An account with this email already exists.');

  res.status(201).json(signIn(res, rows[0]));
});

router.post('/login', async (req, res) => {
  const { email, password } = req.body || {};
  if (typeof email !== 'string' || typeof password !== 'string' || !email || !password) {
    throw new HttpError(400, 'Please enter your email and password.');
  }

  const { rows } = await pool.query('SELECT * FROM users WHERE email = $1', [email.trim().toLowerCase()]);
  const user = rows[0];
  // Same message for both cases, so nobody can discover which emails exist.
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    throw new HttpError(401, 'Incorrect email or password.');
  }

  res.json(signIn(res, user));
});

// Lets the page find out who is logged in after a refresh.
router.get('/me', requireAuth, async (req, res) => {
  const { rows } = await pool.query('SELECT id, name, email FROM users WHERE id = $1', [req.userId]);
  if (!rows[0]) throw new HttpError(401, 'Please log in.');
  res.json({ user: rows[0] });
});

router.post('/logout', (req, res) => {
  res.clearCookie(config.cookieName, cookieOptions);
  res.status(204).end();
});

module.exports = router;
