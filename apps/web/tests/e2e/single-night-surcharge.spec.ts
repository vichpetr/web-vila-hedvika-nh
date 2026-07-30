import { test, expect } from '@playwright/test';

const mockAvailability = (page: import('@playwright/test').Page) =>
  page.route('**/api/availability', async route => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 1700,
        singleNightSurchargePct: 50,
        minDaysBeforeArrival: 0,
        season: { start: '01-01', end: '12-31' },
        occupied: [],
      }),
    });
  });

// Click two day cells by their day-of-month number (avoids nth-index shifting when a
// selected cell drops out of the free-day set).
async function selectRange(page: import('@playwright/test').Page, from: string, to: string) {
  await page.clock.install({ time: new Date('2026-07-01T09:00:00') });
  await mockAvailability(page);
  await page.goto('/cs');
  await expect(page.locator('.calendar-month').first()).toBeVisible({ timeout: 10000 });
  const cal = page.locator('.calendar-month').first(); // July 2026
  const cell = (n: string) => cal.locator('div', { hasText: new RegExp(`^${n}$`) }).last();
  await cell(from).click();
  await cell(to).click();
  await expect(page.locator('form')).toBeVisible();
}

test('one-night stay adds the overhead surcharge', async ({ page }) => {
  await selectRange(page, '10', '11'); // one night
  await expect(page.getByText(/Příplatek za 1 noc/)).toBeVisible();
});

test('two-night stay has no surcharge', async ({ page }) => {
  await selectRange(page, '10', '12'); // two nights
  await expect(page.getByText(/Příplatek za 1 noc/)).toHaveCount(0);
});
