const express = require('express');
const pool = require('../db/pool');
const requireAuth = require('../middleware/auth');
const { validateDate } = require('../utils/validation');
const { today, reportRanges } = require('../utils/dates');
const { SLOT_KEYS } = require('../utils/slots');

const router = express.Router();
router.use(requireAuth);

// With no readings: count is 0 and highest, lowest and average are null.
async function summarize(userId, { from, to }) {
  const { rows } = await pool.query(
    `SELECT COUNT(*)::int AS count,
            MAX(value) AS highest,
            MIN(value) AS lowest,
            ROUND(AVG(value), 1)::float AS average
     FROM readings
     WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3`,
    [userId, from, to]
  );
  return { from, to, ...rows[0] };
}

// GET /api/reports?date=2026-10-15
router.get('/', async (req, res) => {
  const date = validateDate(req.query.date ?? today());
  const ranges = reportRanges(date);

  const [daily, monthToDate, previousMonth, dayReadings, trend] = await Promise.all([
    summarize(req.userId, ranges.daily),
    summarize(req.userId, ranges.monthToDate),
    summarize(req.userId, ranges.previousMonth),
    pool.query(
      `SELECT id, slot, value FROM readings WHERE user_id = $1 AND reading_date = $2
       ORDER BY array_position($3::text[], slot::text)`,
      [req.userId, date, SLOT_KEYS]
    ),
    pool.query(
      `SELECT reading_date AS date, slot, value FROM readings
       WHERE user_id = $1 AND reading_date BETWEEN $2 AND $3
       ORDER BY reading_date`,
      [req.userId, ranges.monthToDate.from, date]
    ),
  ]);

  res.json({
    date,
    daily: { ...daily, readings: dayReadings.rows },
    monthToDate: { ...monthToDate, readings: trend.rows },
    previousMonth,
  });
});

module.exports = router;
