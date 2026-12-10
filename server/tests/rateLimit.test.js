require('dotenv').config({ quiet: true });
const test = require('node:test');
const assert = require('node:assert');

// Set the limits before the app is loaded. Needs no database: login is blocked
// before any query runs, and the first failures stop at validation.
process.env.DATABASE_URL ||= 'postgres://unused';
process.env.JWT_SECRET ||= 'unused';
process.env.LOGIN_RATE_LIMIT = '3';
process.env.REGISTER_RATE_LIMIT = '2';

const request = require('supertest');
const app = require('../src/app');

test('login is blocked after too many failed attempts', async () => {
  const attempt = () => request(app).post('/api/auth/login').send({ email: '', password: '' });
  // Empty fields give a 400 error. The limiter counts every non-successful response.
  for (let i = 0; i < 3; i++) assert.strictEqual((await attempt()).status, 400);

  const blocked = await attempt();
  assert.strictEqual(blocked.status, 429);
  assert.match(blocked.body.error, /Too many attempts/);
});

test('registration is blocked after too many sign-ups from one address', async () => {
  const attempt = () => request(app).post('/api/auth/register').send({});
  assert.strictEqual((await attempt()).status, 400);
  assert.strictEqual((await attempt()).status, 400);
  assert.strictEqual((await attempt()).status, 429);
});
