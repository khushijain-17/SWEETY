require('dotenv').config({ quiet: true });
const test = require('node:test');
const assert = require('node:assert');

// These are pure functions, so no database is needed.
process.env.DATABASE_URL ||= 'postgres://unused';
process.env.JWT_SECRET ||= 'unused';
const { reportRanges, isValidDate } = require('../src/utils/dates');

test('report ranges match the assignment example', () => {
  assert.deepStrictEqual(reportRanges('2026-10-15'), {
    daily: { from: '2026-10-15', to: '2026-10-15' },
    monthToDate: { from: '2026-10-01', to: '2026-10-15' },
    previousMonth: { from: '2026-09-01', to: '2026-09-30' },
  });
});

test('previous month works across a year and in a leap year', () => {
  assert.deepStrictEqual(reportRanges('2026-01-10').previousMonth, { from: '2025-12-01', to: '2025-12-31' });
  assert.strictEqual(reportRanges('2024-03-31').previousMonth.to, '2024-02-29');
});

test('impossible dates are rejected', () => {
  assert.strictEqual(isValidDate('2026-02-30'), false);
  assert.strictEqual(isValidDate('15-10-2026'), false);
  assert.strictEqual(isValidDate('2026-10-15'), true);
});
