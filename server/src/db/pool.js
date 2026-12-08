const { Pool, types } = require('pg');
const config = require('../config');

// Return DATE columns as 'YYYY-MM-DD' strings. By default pg converts them to
// JavaScript Date objects, which can shift the day because of time zones.
types.setTypeParser(types.builtins.DATE, (value) => value);

module.exports = new Pool({ connectionString: config.databaseUrl });
