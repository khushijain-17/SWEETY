const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const config = require('./config');
const errorHandler = require('./middleware/errorHandler');
const HttpError = require('./utils/HttpError');
const { loginLimiter, registerLimiter } = require('./middleware/rateLimit');

const app = express();
// credentials: true lets the browser send the login cookie to the API.
app.use(cors({ origin: config.clientOrigin, credentials: true }));
app.use(cookieParser());
app.use(express.json({ limit: '10kb' }));

app.use('/api/auth/login', loginLimiter);
app.use('/api/auth/register', registerLimiter);
app.use('/api/auth', require('./routes/auth'));
app.use('/api/readings', require('./routes/readings'));
app.use('/api/reports', require('./routes/reports'));

app.use(() => {
  throw new HttpError(404, 'Not found.');
});
app.use(errorHandler);

module.exports = app;
