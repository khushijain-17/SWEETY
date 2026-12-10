require('dotenv').config({ quiet: true });
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');

// Uses the test database. Never the real one.
if (!process.env.TEST_DATABASE_URL) throw new Error('Set TEST_DATABASE_URL in .env');
process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.JWT_SECRET ||= 'test-secret';

const pool = require('../src/db/pool');
const migrate = require('../src/db/setup');

const exists = async (table) =>
  (await pool.query('SELECT to_regclass($1) AS found', [table])).rows[0].found !== null;

function migrationsFolder(files) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'migrations-'));
  for (const [name, sql] of Object.entries(files)) fs.writeFileSync(path.join(dir, name), sql);
  return dir;
}

test.afterEach(async () => {
  await pool.query('DROP TABLE IF EXISTS mig_a, mig_b');
  await pool.query("DELETE FROM schema_migrations WHERE name LIKE 'zz_%'");
});

test.after(() => pool.end());

test('the real migrations create the tables and are recorded once', async () => {
  await migrate();
  assert.deepStrictEqual(await migrate(), []); // second run does nothing
  const { rows } = await pool.query("SELECT name FROM schema_migrations WHERE name = '001_initial.sql'");
  assert.strictEqual(rows.length, 1);
  assert.ok((await exists('users')) && (await exists('readings')));
});

test('new migration files run in order, and only once', async () => {
  const dir = migrationsFolder({
    'zz_2_b.sql': 'CREATE TABLE mig_b (id INT);',
    'zz_1_a.sql': 'CREATE TABLE mig_a (id INT);',
  });
  assert.deepStrictEqual(await migrate(dir), ['zz_1_a.sql', 'zz_2_b.sql']);
  assert.deepStrictEqual(await migrate(dir), []);
  assert.ok((await exists('mig_a')) && (await exists('mig_b')));
});

test('a failing migration is rolled back completely', async () => {
  const dir = migrationsFolder({ 'zz_bad.sql': 'CREATE TABLE mig_a (id INT); SELECT 1/0;' });
  await assert.rejects(() => migrate(dir), /Migration zz_bad.sql failed/);
  assert.strictEqual(await exists('mig_a'), false);
  const { rows } = await pool.query("SELECT 1 FROM schema_migrations WHERE name = 'zz_bad.sql'");
  assert.strictEqual(rows.length, 0);
});
