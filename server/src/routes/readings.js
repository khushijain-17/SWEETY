const express = require('express');
const pool = require('../db/pool');
const requireAuth = require('../middleware/auth');
const HttpError = require('../utils/HttpError');
const { validateDate, validateReading } = require('../utils/validation');
const { SLOTS, SLOT_KEYS } = require('../utils/slots');

const router = express.Router();
router.use(requireAuth);

const COLUMNS = 'id, reading_date AS date, slot, value';

function duplicateError(slot) {
  const article = slot === 'morning_fasting' ? 'a' : 'an';
  return new HttpError(409, `You already have ${article} ${SLOTS[slot]} reading for this date.`);
}

function parseId(text) {
  const id = Number(text);
  if (!Number.isInteger(id) || id < 1 || id > 2147483647) throw new HttpError(404, 'Reading not found.');
  return id;
}

// Checks the "4 per day" and "one per slot" rules.
// excludeId skips the reading being edited.
async function checkDayRules(userId, { date, slot }, excludeId = 0) {
  const { rows } = await pool.query(
    'SELECT slot FROM readings WHERE user_id = $1 AND reading_date = $2 AND id <> $3',
    [userId, date, excludeId]
  );
  if (rows.length >= 4) throw new HttpError(409, 'You can add only 4 readings per day.');
  if (rows.some((row) => row.slot === slot)) throw duplicateError(slot);
}

// Two requests at the same moment can both pass checkDayRules.
// The UNIQUE constraint stops the second one (Postgres error code 23505).
async function save(sql, params, slot) {
  try {
    const { rows } = await pool.query(sql, params);
    return rows[0];
  } catch (err) {
    if (err.code === '23505') throw duplicateError(slot);
    throw err;
  }
}

// Reads a positive whole number from the query string.
function parseNumber(text, fallback, max, name) {
  if (text === undefined) return fallback;
  const number = Number(text);
  if (!Number.isInteger(number) || number < 1 || number > max) {
    throw new HttpError(400, `${name} must be a whole number from 1 to ${max}.`);
  }
  return number;
}

// GET /api/readings?page=1&limit=20   my readings, newest first
// GET /api/readings?date=...          readings for one day
router.get('/', async (req, res) => {
  const page = parseNumber(req.query.page, 1, 100000, 'page');
  const limit = parseNumber(req.query.limit, 20, 100, 'limit');

  const params = [req.userId];
  let where = 'WHERE user_id = $1';
  if (req.query.date !== undefined) {
    params.push(validateDate(req.query.date));
    where += ' AND reading_date = $2';
  }

  const count = await pool.query(`SELECT COUNT(*)::int AS total FROM readings ${where}`, params);
  const { total } = count.rows[0];

  const n = params.length;
  const { rows } = await pool.query(
    `SELECT ${COLUMNS} FROM readings ${where}
     ORDER BY reading_date DESC, array_position($${n + 1}::text[], slot::text)
     LIMIT $${n + 2} OFFSET $${n + 3}`,
    [...params, SLOT_KEYS, limit, (page - 1) * limit]
  );

  res.json({ readings: rows, pagination: { page, limit, total, totalPages: Math.ceil(total / limit) } });
});

router.post('/', async (req, res) => {
  const reading = validateReading(req.body);
  await checkDayRules(req.userId, reading);

  const created = await save(
    `INSERT INTO readings (user_id, reading_date, slot, value)
     VALUES ($1, $2, $3, $4) RETURNING ${COLUMNS}`,
    [req.userId, reading.date, reading.slot, reading.value],
    reading.slot
  );
  res.status(201).json({ reading: created });
});

router.put('/:id', async (req, res) => {
  const id = parseId(req.params.id);
  const reading = validateReading(req.body);

  // Filtering by user_id means you can never touch someone else's reading.
  const existing = await pool.query('SELECT 1 FROM readings WHERE id = $1 AND user_id = $2', [id, req.userId]);
  if (existing.rowCount === 0) throw new HttpError(404, 'Reading not found.');
  await checkDayRules(req.userId, reading, id);

  const updated = await save(
    `UPDATE readings SET reading_date = $1, slot = $2, value = $3, updated_at = NOW()
     WHERE id = $4 AND user_id = $5 RETURNING ${COLUMNS}`,
    [reading.date, reading.slot, reading.value, id, req.userId],
    reading.slot
  );
  if (!updated) throw new HttpError(404, 'Reading not found.');
  res.json({ reading: updated });
});

router.delete('/:id', async (req, res) => {
  const result = await pool.query('DELETE FROM readings WHERE id = $1 AND user_id = $2', [
    parseId(req.params.id),
    req.userId,
  ]);
  if (result.rowCount === 0) throw new HttpError(404, 'Reading not found.');
  res.status(204).end();
});

module.exports = router;
