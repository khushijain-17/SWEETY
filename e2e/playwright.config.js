const { defineConfig } = require('@playwright/test');

// Reads TEST_DATABASE_URL from server/.env (needs Node 20.12 or newer).
try {
  process.loadEnvFile('../server/.env');
} catch {
  // Fine if the variable is already set some other way.
}
if (!process.env.TEST_DATABASE_URL) {
  throw new Error('Set TEST_DATABASE_URL in server/.env. These tests use the test database.');
}

// Separate ports, so your normal dev servers (4000 and 5173) can keep running.
const API_PORT = 4100;
const WEB_PORT = 5174;

module.exports = defineConfig({
  testDir: './tests',
  workers: 1,
  retries: 0,
  reporter: [['list']],
  use: {
    baseURL: `http://localhost:${WEB_PORT}`,
    timezoneId: 'Asia/Kolkata', // the same time zone the API uses for "today"
    locale: 'en-US',
    reducedMotion: 'reduce', // skips Dr. Sweety's intro so tests go straight to the form
    trace: 'retain-on-failure',
  },
  webServer: [
    {
      // Creates the tables in the TEST database, then starts the API.
      command: 'node src/db/setup.js && node src/server.js',
      cwd: '../server',
      port: API_PORT,
      reuseExistingServer: false,
      env: {
        ...process.env,
        DATABASE_URL: process.env.TEST_DATABASE_URL,
        JWT_SECRET: 'e2e-test-secret',
        PORT: String(API_PORT),
        CLIENT_ORIGIN: `http://localhost:${WEB_PORT}`,
        LOGIN_RATE_LIMIT: '100000',
        REGISTER_RATE_LIMIT: '100000',
      },
    },
    {
      // Builds the real production version of the client and serves it.
      command: `npx vite build && npx vite preview --port ${WEB_PORT} --strictPort`,
      cwd: '../client',
      port: WEB_PORT,
      reuseExistingServer: false,
      timeout: 120_000,
      env: { ...process.env, VITE_API_URL: `http://localhost:${API_PORT}/api` },
    },
  ],
});
