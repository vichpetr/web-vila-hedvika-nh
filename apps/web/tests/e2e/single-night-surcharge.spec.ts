import { test, expect } from '@playwright/test';

const mockAvailability = (page: import('@playwright/test').Page) =>
  page.route('**/api/availability', async route => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 1700,
        singleNightSurchargePct: 50,
        minDaysBeforeArrival: 0,
        checkinTime: '16:00',
        checkoutTime: '10:00',
        season: { start: '01-01', end: '12-31' },
        occupied: [],
      }),
    });
  });

// Selected days ARE the nights: 1 clicked day = 1 night, N clicked days = N nights.
async function open(page: import('@playwright/test').Page) {
  await page.clock.install({ time: new Date('2026-07-01T09:00:00') });
  await mockAvailability(page);
  await page.goto('/cs');
  await expect(page.locator('.calendar-month').first()).toBeVisible({ timeout: 10000 });
  return page.locator('.calendar-month').first(); // July 2026
}
const cell = (cal: import('@playwright/test').Locator, n: string) =>
  cal.locator('button', { hasText: new RegExp(`^${n}$`) }).last();

test('one selected day = one night, surcharge + arrival/departure shown', async ({ page }) => {
  const cal = await open(page);
  await cell(cal, '10').click(); // single day → one night (arrive 10, depart 11)
  await expect(page.getByRole('button', { name: 'Pokračovat ke kontaktu' })).toBeVisible();
  await expect(page.getByText(/Příplatek za 1 noc/)).toBeVisible();
  await expect(page.getByText(/Odjezd/)).toBeVisible();          // arrival/departure box
  await expect(page.getByText(/11\. 7\. 2026/).first()).toBeVisible(); // departure = day after the night
});

test('two selected days = two nights, no surcharge', async ({ page }) => {
  const cal = await open(page);
  await cell(cal, '10').click();
  await cell(cal, '11').click(); // two days → two nights
  await expect(page.getByRole('button', { name: 'Pokračovat ke kontaktu' })).toBeVisible();
  await expect(page.getByText(/Příplatek za 1 noc/)).toHaveCount(0);
});
