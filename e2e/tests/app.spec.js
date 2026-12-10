const { test, expect } = require('@playwright/test');

// Each test signs up a brand new user, so tests never depend on each other.
let counter = 0;
async function signUp(page, name = 'Test User') {
  const email = `e2e-${Date.now()}-${counter++}@test.dev`;
  await page.goto('/');
  await page.getByRole('button', { name: /Create an account/ }).click();
  await page.getByLabel('Name').fill(name);
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill('password123');
  await page.getByRole('button', { name: 'Sign up' }).click();
  await expect(page.getByText(`Hi, ${name}`)).toBeVisible();
  return { email, password: 'password123' };
}

async function addReading(page, { slot, value, date }) {
  if (date) await page.getByLabel('Date', { exact: true }).fill(date);
  await page.getByLabel('Time slot').selectOption(slot);
  await page.getByLabel('Value (mg/dl)').fill(String(value));
  await page.getByRole('button', { name: 'Add reading' }).click();
}

const error = (page) => page.getByRole('alert');
const dayTable = (page) =>
  page.locator('section.card').filter({ has: page.getByRole('heading', { name: /Readings for/ }) });
const reportCard = (page, title) =>
  page.locator('.report').filter({ has: page.getByRole('heading', { name: title, exact: true }) });

// Today in the same time zone as the API, as YYYY-MM-DD parts.
function todayParts() {
  const [year, month, day] = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' })
    .format(new Date())
    .split('-')
    .map(Number);
  return { year, month, day };
}

test('sign up, log out, then log in again', async ({ page }) => {
  const user = await signUp(page, 'Asha');
  await page.getByRole('button', { name: 'Log out' }).click();

  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill(user.password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByText('Hi, Asha')).toBeVisible();
});

test('a wrong password shows an error', async ({ page }) => {
  const user = await signUp(page);
  await page.getByRole('button', { name: 'Log out' }).click();

  await page.getByLabel('Email').fill(user.email);
  await page.getByLabel('Password').fill('not-the-password');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(error(page)).toHaveText('Incorrect email or password.');
});

test('login survives a refresh and logout ends the session', async ({ page }) => {
  await signUp(page, 'Ravi');
  await page.reload();
  await expect(page.getByText('Hi, Ravi')).toBeVisible();

  await page.getByRole('button', { name: 'Log out' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Log in' })).toBeVisible();
});

test('the login token is not readable from JavaScript', async ({ page }) => {
  await signUp(page);
  const visible = await page.evaluate(
    () => document.cookie.includes('sweety_token') || JSON.stringify(localStorage).includes('eyJ')
  );
  expect(visible).toBe(false);
});

test('validation messages for the value and the date', async ({ page }) => {
  await signUp(page);
  const add = page.getByRole('button', { name: 'Add reading' });

  await add.click();
  await expect(error(page)).toHaveText('Please enter a glucose value.');

  for (const value of ['39', '601']) {
    await page.getByLabel('Value (mg/dl)').fill(value);
    await add.click();
    await expect(error(page)).toHaveText('Value must be between 40 and 600 mg/dl.');
  }

  await page.getByLabel('Value (mg/dl)').fill('120.5');
  await add.click();
  await expect(error(page)).toHaveText('Value must be a whole number.');

  await page.getByLabel('Value (mg/dl)').fill('120');
  await page.getByLabel('Date', { exact: true }).fill('2999-01-01');
  await add.click();
  await expect(error(page)).toHaveText('Date cannot be in the future.');
});

test('add, reject a duplicate slot, edit and delete a reading', async ({ page }) => {
  await signUp(page);
  await addReading(page, { slot: 'after_lunch', value: 120 });
  const row = dayTable(page).getByRole('row', { name: /After lunch/ });
  await expect(row).toContainText('120');

  await addReading(page, { slot: 'after_lunch', value: 130 });
  await expect(error(page)).toHaveText('You already have an After lunch reading for this date.');

  await row.getByRole('button', { name: 'Edit' }).click();
  await page.getByLabel('Value (mg/dl)').fill('135');
  await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(row).toContainText('135');

  page.once('dialog', (dialog) => dialog.accept());
  await row.getByRole('button', { name: 'Delete' }).click();
  await expect(row).toHaveCount(0);
  await expect(page.getByText('No readings for this day yet')).toBeVisible();
});

test('a fifth reading on one day is refused', async ({ page }) => {
  await signUp(page);
  const slots = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];
  for (const [i, slot] of slots.entries()) {
    await addReading(page, { slot, value: 100 });
    // header row + the readings added so far
    await expect(dayTable(page).getByRole('row')).toHaveCount(i + 2);
  }

  await addReading(page, { slot: 'after_dinner', value: 110 });
  await expect(error(page)).toHaveText('You can add only 4 readings per day.');
});

test('reports show highest, lowest, average and count', async ({ page }) => {
  await signUp(page);
  await addReading(page, { slot: 'morning_fasting', value: 100 });
  await expect(dayTable(page).getByRole('row', { name: /Morning/ })).toBeVisible();
  await addReading(page, { slot: 'after_lunch', value: 101 });
  await expect(dayTable(page).getByRole('row', { name: /After lunch/ })).toBeVisible();
  await addReading(page, { slot: 'after_dinner', value: 101 });
  await expect(dayTable(page).getByRole('row', { name: /After dinner/ })).toBeVisible();

  const daily = reportCard(page, 'Daily');
  await expect(daily).toContainText('101 mg/dl'); // highest
  await expect(daily).toContainText('100 mg/dl'); // lowest
  await expect(daily).toContainText('100.7 mg/dl'); // average, 1 decimal
  await expect(daily.locator('dd').last()).toHaveText('3'); // count
  await expect(reportCard(page, 'Month-to-date').locator('dd').last()).toHaveText('3');
});

test('empty periods show a friendly message', async ({ page }) => {
  await signUp(page);
  await expect(page.getByText('No readings in this period yet.')).toHaveCount(3);
  await expect(page.getByText('No readings to chart yet.')).toBeVisible();
});

test('the previous-month report counts last month only', async ({ page }) => {
  await signUp(page);
  const { year, month } = todayParts();
  const prev = month === 1 ? { year: year - 1, month: 12 } : { year, month: month - 1 };
  const lastMonthDay = `${prev.year}-${String(prev.month).padStart(2, '0')}-15`;

  await addReading(page, { slot: 'after_lunch', value: 150, date: lastMonthDay });
  await expect(page.getByText('Reading saved')).toBeVisible();

  // Go back to today. The reading must be in "previous month", not "month-to-date".
  const today = `${year}-${String(month).padStart(2, '0')}-${String(todayParts().day).padStart(2, '0')}`;
  await page.getByLabel('Selected date').fill(today);
  await expect(reportCard(page, 'Monthly (previous month)').locator('dd').last()).toHaveText('1');
  await expect(reportCard(page, 'Month-to-date')).toContainText('No readings in this period yet.');
});

test("one user cannot see another user's readings", async ({ page }) => {
  await signUp(page, 'First');
  await addReading(page, { slot: 'after_lunch', value: 222 });
  await expect(dayTable(page).getByRole('row', { name: /After lunch/ })).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();

  await signUp(page, 'Second');
  await expect(page.getByText('No readings for this day yet')).toBeVisible();
  await expect(page.getByText('You have not added any readings yet.')).toBeVisible();
  await expect(page.getByText('222')).toHaveCount(0);
});

test('the full list is paginated', async ({ page }) => {
  await signUp(page);

  // Creating 24 readings through the form would be slow, so use the API with the same login cookie.
  // 4 readings a day for the 6 days before today.
  const slots = ['morning_fasting', 'after_breakfast', 'after_lunch', 'after_dinner'];
  for (let daysAgo = 1; daysAgo <= 6; daysAgo++) {
    const date = new Date(Date.now() + 5.5 * 3600 * 1000 - daysAgo * 86400 * 1000).toISOString().slice(0, 10);
    for (const slot of slots) {
      const res = await page.request.post('http://localhost:4100/api/readings', {
        data: { date, slot, value: 100 + daysAgo },
      });
      expect(res.status()).toBe(201);
    }
  }

  await page.reload();
  const history = page.locator('section.card').filter({ has: page.getByRole('heading', { name: 'All readings' }) });
  await expect(history).toContainText('Page 1 of 2');
  await expect(history.getByRole('row')).toHaveCount(21); // header + 20 readings

  await history.getByRole('button', { name: 'Next' }).click();
  await expect(history).toContainText('Page 2 of 2');
  await expect(history.getByRole('row')).toHaveCount(5); // header + the last 4
});
