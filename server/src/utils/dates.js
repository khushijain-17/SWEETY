const config = require('../config');

// Today's date as 'YYYY-MM-DD' in the app's time zone.
function today() {
  // The en-CA locale formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat('en-CA', { timeZone: config.timeZone }).format(new Date());
}

// True only for real calendar dates written as 'YYYY-MM-DD'.
function isValidDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = new Date(`${text}T00:00:00Z`);
  // Rejects values like 2026-02-30, which JavaScript would roll into March.
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text) && text >= '1900-01-01';
}

function reportRanges(selected) {
  const [year, month] = selected.split('-').map(Number);
  const format = (date) => date.toISOString().slice(0, 10);

  // Date.UTC months start at 0. Day 0 means "last day of the month before".
  return {
    daily: { from: selected, to: selected },
    monthToDate: { from: format(new Date(Date.UTC(year, month - 1, 1))), to: selected },
    previousMonth: {
      from: format(new Date(Date.UTC(year, month - 2, 1))),
      to: format(new Date(Date.UTC(year, month - 1, 0))),
    },
  };
}

module.exports = { today, isValidDate, reportRanges };
