const HttpError = require('./HttpError');
const { today, isValidDate } = require('./dates');
const { SLOT_KEYS } = require('./slots');

function validateDate(date) {
  if (!isValidDate(date)) throw new HttpError(400, 'Please enter a valid date.');
  if (date > today()) throw new HttpError(400, 'Date cannot be in the future.');
  return date;
}

function validateReading(body = {}) {
  const { date, slot, value } = body;

  if (value === undefined || value === null || String(value).trim() === '') {
    throw new HttpError(400, 'Please enter a glucose value.');
  }
  const number = Number(value);
  if (!['number', 'string'].includes(typeof value) || !Number.isInteger(number)) {
    throw new HttpError(400, 'Value must be a whole number.');
  }
  if (number < 40 || number > 600) {
    throw new HttpError(400, 'Value must be between 40 and 600 mg/dl.');
  }
  if (!SLOT_KEYS.includes(slot)) throw new HttpError(400, 'Please choose a time slot.');

  return { date: validateDate(date), slot, value: number };
}

function validateRegistration(body = {}) {
  const name = typeof body.name === 'string' ? body.name.trim() : '';
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  if (!name || name.length > 100) throw new HttpError(400, 'Please enter your name (up to 100 characters).');
  if (email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, 'Please enter a valid email.');
  }
  // bcrypt ignores everything after 72 bytes.
  if (password.length < 8 || Buffer.byteLength(password) > 72) {
    throw new HttpError(400, 'Password must be 8 to 72 characters.');
  }
  return { name, email, password };
}

module.exports = { validateDate, validateReading, validateRegistration };
