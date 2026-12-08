const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const pool = require('../db/pool');
const config = require('../config');
const HttpError = require('../utils/HttpError');
const { validateRegistration } = require('../utils/validation');

const router = express.Router();

function signIn(user) {
  const token = jwt.sign({ userId: user.id }, config.jwtSecret, { expiresIn: '1d' });
  return { token, user: { id: user.id, name: user.name, email: user.email } };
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

  res.status(201).json(signIn(rows[0]));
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

  res.json(signIn(user));
});

module.exports = router;
