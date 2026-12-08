# Sweety – Blood Glucose Tracker

Node.js + Express + PostgreSQL API with a React (Vite) client.

## Requirements
- Node.js 20 or newer
- PostgreSQL 14 or newer

## Database setup
```bash
psql -U postgres -c "CREATE DATABASE sweety;"
psql -U postgres -c "CREATE DATABASE sweety_test;"
```

## Server
```bash
cd server
npm install
cp .env.example .env     # then edit the database password and JWT_SECRET
npm run db:setup         # creates the tables
npm run seed             # demo user: demo@sweety.app / Demo@1234
npm run dev              # http://localhost:4000
```

## Client
Open a second terminal while the server is running.
```bash
cd client
npm install
npm run dev              # http://localhost:5173
```
The client calls `http://localhost:4000/api` by default. To change it, copy `client/.env.example` to `client/.env`.

## Tests
```bash
cd server
npm test
```
The tests empty the database in `TEST_DATABASE_URL`, so never point it at real data.

Client tests (React Testing Library):
```bash
cd client
npm test
```

## Bonus tasks done
- Pagination on `GET /api/readings`
- Line chart of the month's readings (Recharts)
- React Testing Library tests for the reading form

## API
All routes except register and login need `Authorization: Bearer <token>`.

| Method | Route | Body / query |
|---|---|---|
| POST | /api/auth/register | name, email, password |
| POST | /api/auth/login | email, password |
| GET | /api/readings | `?page=1&limit=20` (limit up to 100), optional `date=YYYY-MM-DD` |
| POST | /api/readings | date, slot, value |
| PUT | /api/readings/:id | date, slot, value |
| DELETE | /api/readings/:id | |
| GET | /api/reports | `?date=YYYY-MM-DD` (default today) |

Slots: `morning_fasting`, `after_breakfast`, `after_lunch`, `after_dinner`.

## Notes

### Assumptions
- "Today" is decided in `APP_TIMEZONE` (default Asia/Kolkata).
- "Monthly" means the whole month before the selected date's month.
- Passwords must be 8 to 72 characters.
- To edit or delete an older reading, pick its date (or click it in "All readings").
- The chart shows the selected month up to the selected date.
- The report average is rounded to 1 decimal; highest and lowest are whole numbers.

### With more time
- End-to-end tests for the whole app
- Rate limiting on login
- Database migrations instead of a single schema file
- Storing the token in an httpOnly cookie
