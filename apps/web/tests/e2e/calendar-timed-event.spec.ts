import { test, expect } from '@playwright/test';

// A timed Google Calendar event (with a +02:00 offset) must occupy whole nights by its
// LOCAL date, not shift by a day due to UTC-midnight parsing. Event Aug 1 10:00 →
// Aug 8 11:00 = arrival Aug 1, departure Aug 8: days Aug 1–7 occupied, Aug 8 free
// (departure day is bookable by the next guest).
test('timed google event occupies days by date, not shifted', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-07-01T09:00:00') }); // August is comfortably future
  await page.route('**/api/availability', async route => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 1700,
        minDaysBeforeArrival: 0,
        season: { start: '01-01', end: '12-31' },
        occupied: [{ start: '2026-08-01T10:00:00+02:00', end: '2026-08-08T11:00:00+02:00', status: 'confirmed' }],
      }),
    });
  });
  await page.goto('/cs');
  await expect(page.locator('.calendar-month').first()).toBeVisible({ timeout: 10000 });
  for (let i = 0; i < 24; i++) {
    const hdr = await page.locator('.calendar-month h4').first().textContent();
    if (hdr && /Srpen 2026/.test(hdr)) break;
    await page.getByRole('button', { name: /Další měsíc/ }).click();
    await page.waitForTimeout(80);
  }
  const cal = page.locator('.calendar-month').first();
  const cell = (n: string) => cal.locator('button', { hasText: new RegExp(`^${n}$`) }).last();
  const cursor = (n: string) => cell(n).evaluate(el => getComputedStyle(el).cursor);

  // Occupied days are cursor-not-allowed; a free/bookable day is cursor-pointer.
  expect(await cursor('1')).toBe('not-allowed'); // arrival day → occupied (not shifted to Aug 2)
  expect(await cursor('4')).toBe('not-allowed'); // middle night
  expect(await cursor('8')).toBe('pointer');     // departure day → free & bookable
});
