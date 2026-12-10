# Sweety – Blood Glucose Tracker

Sweety is a small web app where a diabetes patient records up to 4 blood glucose readings a day
(Morning fasting, After breakfast, After lunch, After dinner) and looks at daily, month-to-date and
previous-month reports. I built it with a Node.js + Express API, a PostgreSQL database and a React (Vite) frontend.
The friendly doctor on the login page is Dr. Sweety, the app's mascot.

## Screenshots

[screenshots folder](https://github.com/khushijain-17/SWEETY/tree/main/screenshots).

## What it can do

- Sign up and log in. Passwords are hashed with bcrypt, and every user only sees their own readings.
- Add, view, edit and delete readings (date, time slot, value in mg/dl).
- Validation with clear messages in the UI and on the server:
  - value required, a whole number between 40 and 600
  - one reading per slot per day, at most 4 readings per day
  - the date cannot be in the future
- Reports: highest, lowest, average (1 decimal) and number of readings for the selected day,
  the month so far, and the whole previous month. Each one has an empty state. The daily report lists every reading with its slot.

**Bonus tasks I did:** pagination on `GET /api/readings`, a line chart of the month (Recharts),
and React Testing Library tests for the reading form.

**A few extras:** login token in an `httpOnly` cookie, rate limiting on login and sign-up,
database migrations, and end-to-end tests with Playwright.

## Requirements

- Node.js 22.12 or newer
- PostgreSQL 14 or newer (I used 17)

## 1. Install and set up the database

Create two databases, one for the app and one for the tests:

```bash
psql -U postgres -c "CREATE DATABASE sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test;"
```

On Windows, if `psql` is not recognised, use its full path, for example
`"C:\Program Files\PostgreSQL\17\bin\psql.exe"` (in PowerShell put `&` in front of it).

Then set up the server:

```bash
cd server
npm install
cp .env.example .env      # on Windows: copy .env.example .env
```

Open `server/.env` and fill in your PostgreSQL password in `DATABASE_URL` and `TEST_DATABASE_URL`,
and put any long random text in `JWT_SECRET`. `.env.example` lists every variable.
If your password has special characters, URL-encode them (`@` becomes `%40`).

Create the tables and the demo data:

```bash
npm run db:setup          # applies the database migrations (safe to run again)
npm run seed              # creates the demo user with about 60 days of readings
```

**Demo login:** `demo@sweety.app` / `Demo@1234`

## 2. Run the server

```bash
cd server
npm run dev               # http://localhost:4000
```

## 3. Run the client

In a second terminal:

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

The client talks to `http://localhost:4000/api`. To use another address, copy `client/.env.example` to `client/.env`.

## 4. Run the tests

There are three sets of tests. **They all use `TEST_DATABASE_URL`, and the API tests delete everything in it, so never point it at real data.**

```bash
# API tests (23): validation, login, ownership, reports, migrations, rate limiting
cd server
npm test

# Reading form tests with React Testing Library (6)
cd client
npm test

# End-to-end tests in a real browser (12). The first time, install the browser:
cd e2e
npm install
npx playwright install chromium
npm test
```

The end-to-end tests start their own API (port 4100) and client (port 5174), so the normal dev servers can stay running.
Don't run them at the same time as the API tests, because both use the test database.

## Project structure

```
server/
  src/app.js, server.js        Express app and start-up
  src/routes/                  auth, readings, reports
  src/middleware/              login check, rate limiting, error handler
  src/utils/                   validation, dates, time slots
  src/db/migrations/           SQL migrations
  src/db/setup.js, seed.js     migration runner and demo data
  tests/                       API tests
client/src/                    React app (pages, components, tests)
e2e/                           Playwright end-to-end tests
```

## API

Every route except register, login and logout needs the login cookie.

| Method | Route              | Body / query                                                     |
| ------ | ------------------ | ---------------------------------------------------------------- |
| POST   | /api/auth/register | name, email, password                                            |
| POST   | /api/auth/login    | email, password                                                  |
| GET    | /api/auth/me       |                                                                  |
| POST   | /api/auth/logout   |                                                                  |
| GET    | /api/readings      | `?page=1&limit=20` (limit up to 100), optional `date=YYYY-MM-DD` |
| POST   | /api/readings      | date, slot, value                                                |
| PUT    | /api/readings/:id  | date, slot, value                                                |
| DELETE | /api/readings/:id  |                                                                  |
| GET    | /api/reports       | `?date=YYYY-MM-DD` (default today)                               |

Slots: `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.

Database changes are SQL files in `server/src/db/migrations`. To change the database, add a new numbered file;
`npm run db:setup` runs the ones that have not been applied yet.

## Notes

### Assumptions

- "Today" and "in the future" are decided in the time zone set by `APP_TIMEZONE` (default Asia/Kolkata).
- The brief says "Monthly" is the whole previous month. I take that as the month before the selected date's month
  (for 15 Oct 2026 it is 1–30 Sep 2026), and "Month-to-date" as the 1st of the selected month up to the selected date.
- The 4-readings-per-day rule is checked before the one-per-slot rule, so a fifth reading gets the "4 per day" message.
- When a reading is edited, it is checked against the day's other readings but not against itself.
  Deleting a reading frees up its slot again.
- Readings are shown one day at a time. To edit or delete an older reading, pick its date or click it in "All readings".
- The chart shows the selected month up to the selected date.
- Highest and lowest are whole numbers; the average is rounded to 1 decimal.
- Passwords must be 8 to 72 characters (bcrypt ignores anything longer).
- Dates are stored as plain dates (no time), so a time zone can never move a reading to another day.
- The API and the client run on the same site (localhost, different ports), so the login cookie uses `SameSite=Lax`.
- Rate limits: 10 failed logins per 15 minutes and 20 sign-ups per hour for each IP address.

### What I would improve with more time

- Docker Compose, to start the database, API and client with one command.
- Keep the rate limiter's counters in Redis. They are in memory now, so they reset when the server restarts
  and would not be shared between several servers.
- CSRF tokens, and a different cookie setup if the API and the client were ever hosted on different domains.
- Run all three test suites automatically in GitHub Actions.
- Split the chart code out of the main bundle (the build warns that it is over 500 kB).
- The other bonus tasks: Redis caching of reports, a BullMQ reminder job, and a doctor role.
