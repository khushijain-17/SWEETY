const fs = require('node:fs');
const path = require('node:path');
const pool = require('./pool');

async function setup() {
  const schema = fs.readFileSync(path.join(__dirname, 'schema.sql'), 'utf8');
  await pool.query(schema);
}

module.exports = setup;

if (require.main === module) {
  setup()
    .then(() => console.log('Database tables are ready.'))
    .catch((err) => {
      console.error(err);
      process.exitCode = 1;
    })
    .finally(() => pool.end());
}
