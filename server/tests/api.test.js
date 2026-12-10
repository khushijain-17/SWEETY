require('dotenv').config({ quiet: true });
const test = require('node:test');
const assert = require('node:assert');

// Always use the test database, because these tests delete data.
if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL in .env');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET ||= 'test-secret';
// These tests register many users, so switch the rate limits off.
process.env.LOGIN_RATE_LIMIT = '100000';
process.env.REGISTER_RATE_LIMIT = '100000';

const request = require('supertest');
const app = require('../src/app');
const pool = require('../src/db/pool');
const setup = require('../src/db/setup');

let asha;
let ravi;

async function register(email) {
  const res = await request(app).post('/api/auth/register').send({ name: 'Test', email, password: 'password123' });
  return `Bearer ${res.body.token}`;
}

const add = (token, body) =>
  request(app)
    .post('/api/readings')
    .set('Authorization', token)
    .send({ date: '2026-10-15', slot: 'after_lunch', value: 120, ...body });

test.before(async () => {
  await setup();
});

test.beforeEach(async () => {
  await pool.query('TRUNCATE users, readings RESTART IDENTITY CASCADE');
  asha = await register('asha@test.com');
  ravi = await register('ravi@test.com');
});

test.after(() => pool.end());

test('password is stored hashed', async () => {
  const { rows } = await pool.query('SELECT password_hash FROM users LIMIT 1');
  assert.notStrictEqual(rows[0].password_hash, 'password123');
  assert.match(rows[0].password_hash, /^\$2[aby]\$/);
});

test('login works and a wrong password is refused', async () => {
  const login = (password) => request(app).post('/api/auth/login').send({ email: 'asha@test.com', password });
  assert.strictEqual((await login('password123')).status, 200);
  assert.strictEqual((await login('wrong-password')).status, 401);
});

test('readings need a login', async () => {
  assert.strictEqual((await request(app).get('/api/readings')).status, 401);
});

test('invalid values and dates show the right message', async () => {
  const cases = [
    [{ value: '' }, 'Please enter a glucose value.'],
    [{ value: 39 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 601 }, 'Value must be between 40 and 600 mg/dl.'],
    [{ value: 100.5 }, 'Value must be a whole number.'],
    [{ date: '2999-01-01' }, 'Date cannot be in the future.'],
  ];
  for (const [body, message] of cases) {
    const res = await add(asha, body);
    assert.strictEqual(res.status, 400);
    assert.strictEqual(res.body.error, message);
  }
});

test('boundary values 40 and 600 are accepted', async () => {
  assert.strictEqual((await add(asha, { value: 40 })).status, 201);
  assert.strictEqual((await add(asha, { slot: 'after_dinner', value: 600 })).status, 201);
});

test('only one reading per slot per day', async () => {
  await add(asha);
  const res = await add(asha);
  assert.strictEqual(res.status, 409);
  assert.strictEqual(res.body.error, 'You already have an After lunch reading for this date.');
});

test('a fifth reading on the same day is refused', async () => {
  for (const slot of ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner']) {
    await add(asha, { slot });
  }
  const res = await add(asha);
  assert.strictEqual(res.body.error, 'You can add only 4 readings per day.');
});

test('a user cannot see, edit or delete another user\'s reading', async () => {
  const { body } = await add(asha);
  const url = `/api/readings/${body.reading.id}`;

  const list = await request(app).get('/api/readings').set('Authorization', ravi);
  assert.deepStrictEqual(list.body.readings, []);

  const edit = await request(app)
    .put(url)
    .set('Authorization', ravi)
    .send({ date: '2026-10-15', slot: 'after_lunch', value: 200 });
  assert.strictEqual(edit.status, 404);
  assert.strictEqual((await request(app).delete(url).set('Authorization', ravi)).status, 404);
});

test('owner can edit and delete a reading', async () => {
  const { body } = await add(asha);
  const url = `/api/readings/${body.reading.id}`;

  const edit = await request(app)
    .put(url)
    .set('Authorization', asha)
    .send({ date: '2026-10-15', slot: 'after_lunch', value: 130 });
  assert.strictEqual(edit.body.reading.value, 130);
  assert.strictEqual((await request(app).delete(url).set('Authorization', asha)).status, 204);
});

test('report gives highest, lowest, average and count', async () => {
  await add(asha, { slot: 'morning_fasting', value: 100 });
  await add(asha, { slot: 'after_lunch', value: 101 });
  await add(asha, { slot: 'after_dinner', value: 101 });
  await add(asha, { date: '2026-10-01', value: 200 });

  const res = await request(app).get('/api/reports?date=2026-10-15').set('Authorization', asha);
  const { daily, monthToDate, previousMonth } = res.body;

  assert.deepStrictEqual(
    [daily.highest, daily.lowest, daily.average, daily.count],
    [101, 100, 100.7, 3]
  );
  assert.strictEqual(daily.readings[0].slot, 'morning_fasting');
  assert.strictEqual(monthToDate.count, 4);
  assert.strictEqual(previousMonth.count, 0);
  assert.strictEqual(previousMonth.average, null);
});

test('readings are paginated, newest first', async () => {
  await add(asha, { date: '2026-10-01' });
  await add(asha, { date: '2026-10-02' });
  await add(asha, { date: '2026-10-03' });
  const get = (query) => request(app).get(`/api/readings${query}`).set('Authorization', asha);

  const second = await get('?page=2&limit=2');
  assert.deepStrictEqual(second.body.pagination, { page: 2, limit: 2, total: 3, totalPages: 2 });
  assert.deepStrictEqual(second.body.readings.map((r) => r.date), ['2026-10-01']);
  assert.strictEqual((await get('?page=0')).status, 400);
  assert.strictEqual((await get('?limit=1000')).status, 400);
});
