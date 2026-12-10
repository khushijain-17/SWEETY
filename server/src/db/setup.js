const fs = require('node:fs');
const path = require('node:path');
const pool = require('./pool');

const MIGRATIONS_DIR = path.join(__dirname, 'migrations');

// Applies every .sql file in the migrations folder that has not been applied yet,
// in file name order (001_..., 002_...). Returns the names it applied.
// To change the database later, add a new file; never edit one already applied.
async function migrate(dir = MIGRATIONS_DIR) {
  const client = await pool.connect();
  try {
    // Only one process may migrate at a time (for example two servers starting together).
    await client.query('SELECT pg_advisory_lock(727274)');
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        name       TEXT PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )`);
    const { rows } = await client.query('SELECT name FROM schema_migrations');
    const done = new Set(rows.map((row) => row.name));

    const applied = [];
    for (const file of fs.readdirSync(dir).filter((name) => name.endsWith('.sql')).sort()) {
      if (done.has(file)) continue;
      const sql = fs.readFileSync(path.join(dir, file), 'utf8');
      try {
        // One transaction per file: if it fails, nothing from it is kept.
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [file]);
        await client.query('COMMIT');
      } catch (err) {
        await client.query('ROLLBACK');
        err.message = `Migration ${file} failed: ${err.message}`;
        throw err;
      }
      applied.push(file);
    }
    return applied;
  } finally {
    await client.query('SELECT pg_advisory_unlock(727274)').catch(() => {});
    client.release();
  }
}

module.exports = migrate;

if (require.main === module) {
  migrate()
    .then((applied) =>
      console.log(applied.length ? `Applied: ${applied.join(', ')}` : 'Database is already up to date.')
    )
    .catch((err) => {
      console.error(err.message);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
