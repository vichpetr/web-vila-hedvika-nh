import { test, expect } from '@playwright/test';

// The calendar hides out-of-season days (default season 04-01–09-30) and short-notice
// days, so the mock has to pin the season and the lead time and the clock has to be
// frozen inside it. Without that the suite passes only while the real date happens to
// fall in the season — it went red on 1 October with zero bookable cells to click.
const mockAvailability = (page: import('@playwright/test').Page) =>
  page.route('**/api/availability', async route => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 3500,
        minDaysBeforeArrival: 0,
        season: { start: '01-01', end: '12-31' },
        occupied: [],
      }),
    });
  });

const cell = (cal: import('@playwright/test').Locator, n: string) =>
  cal.locator('button', { hasText: new RegExp(`^${n}$`) }).last();

test.describe('Booking Flow', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.install({ time: new Date('2026-07-01T09:00:00') });
    await mockAvailability(page);
    await page.goto('/cs');
  });

  // Selected days ARE the nights: 10 + 12 clicked = arrival 10 July, departure 13 July.
  const selectRange = async (page: import('@playwright/test').Page) => {
    const cal = page.locator('.calendar-month').first(); // July 2026
    await expect(cal).toBeVisible({ timeout: 10000 });
    await cell(cal, '10').click();
    await cell(cal, '12').click();
    await expect(page.locator('form')).toHaveCount(0);
    await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  };

  test('should show validation errors for empty form', async ({ page }) => {
    await selectRange(page);

    const form = page.locator('form');
    await expect(form).toBeVisible({ timeout: 10000 });

    const submitBtn = form.getByRole('button', { name: 'Potvrdit rezervaci' });
    await expect(submitBtn).toBeEnabled();
    await submitBtn.click();

    await expect(page.getByText('Jméno je povinné.')).toBeVisible();
    await expect(page.getByText('Příjmení je povinné.')).toBeVisible();
    await expect(page.getByText('Zadejte platnou e-mailovou adresu.')).toBeVisible();
    await expect(page.getByText('Vyberte počet ubytovaných osob.')).toBeVisible();
  });

  test('should successfully submit booking with valid data', async ({ page }) => {
    await page.route('**/api/booking', async route => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ success: true }),
      });
    });

    await selectRange(page);

    const form = page.locator('form');
    await expect(form).toBeVisible();

    await page.fill('#firstName', 'Jan');
    await page.fill('#lastName', 'Novák');
    await page.fill('#email', 'jan.novak@example.com');
    await page.fill('#phone', '+420 777 666 555');
    await page.getByRole('radio', { name: '4 osoby' }).check();

    const submitBtn = form.getByRole('button', { name: 'Potvrdit rezervaci' });
    await expect(submitBtn).toBeEnabled({ timeout: 10000 });
    await submitBtn.click();

    await expect(page.getByText('Rezervace byla úspěšně odeslána!')).toBeVisible({ timeout: 15000 });
  });
});
