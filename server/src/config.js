require('dotenv').config({ quiet: true });

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing environment variable: ${name}`);
  return value;
}

module.exports = {
  port: Number(process.env.PORT) || 4000,
  databaseUrl: required('DATABASE_URL'),
  jwtSecret: required('JWT_SECRET'),
  cookieName: 'sweety_token',
  // Cookies marked Secure are only sent over HTTPS, so switch this on in production.
  cookieSecure: process.env.NODE_ENV === 'production',
  clientOrigin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  // Attempts allowed per IP address. Login counts only failed attempts.
  loginLimit: Number(process.env.LOGIN_RATE_LIMIT) || 10,
  loginWindowMinutes: Number(process.env.LOGIN_RATE_WINDOW_MINUTES) || 15,
  registerLimit: Number(process.env.REGISTER_RATE_LIMIT) || 20,
  timeZone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
};
