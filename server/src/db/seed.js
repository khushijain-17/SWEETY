const bcrypt = require('bcrypt');
const pool = require('./pool');
const setup = require('./setup');
const { today } = require('../utils/dates');
const { SLOT_KEYS } = require('../utils/slots');

const DEMO = { name: 'Demo Patient', email: 'demo@sweety.app', password: 'Demo@1234' };
const DAYS = 60; // enough to fill the current and previous month
const BASE = [100, 150, 140, 160]; // typical value for each slot

async function seed() {
  await setup();
  const hash = await bcrypt.hash(DEMO.password, 10);
  const { rows } = await pool.query(
    `INSERT INTO users (name, email, password_hash) VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE SET name = EXCLUDED.name, password_hash = EXCLUDED.password_hash
     RETURNING id`,
    [DEMO.name, DEMO.email, hash]
  );
  const userId = rows[0].id;
  await pool.query('DELETE FROM readings WHERE user_id = $1', [userId]);

  const start = new Date(`${today()}T00:00:00Z`);
  for (let day = 0; day < DAYS; day++) {
    const date = new Date(start);
    date.setUTCDate(start.getUTCDate() - day);

    for (let i = 0; i < SLOT_KEYS.length; i++) {
      // Leave today partly empty so you can try adding a reading.
      if (day === 0 && i > 1) continue;
      const value = BASE[i] + ((day * 7 + i * 11) % 41) - 20;
      await pool.query(
        'INSERT INTO readings (user_id, reading_date, slot, value) VALUES ($1, $2, $3, $4)',
        [userId, date.toISOString().slice(0, 10), SLOT_KEYS[i], value]
      );
    }
  }
  console.log(`Seeded. Log in with ${DEMO.email} / ${DEMO.password}`);
}

seed()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => pool.end());
