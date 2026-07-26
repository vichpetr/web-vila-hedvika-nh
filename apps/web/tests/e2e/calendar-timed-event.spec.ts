import { test, expect } from '@playwright/test';

// A timed Google Calendar event (with a +02:00 offset) must occupy whole nights by
// its LOCAL date, not shift by a day due to UTC-midnight parsing. Event Aug 1 10:00 →
// Aug 8 11:00 = arrival Aug 1, checkout Aug 8: nights Aug 1–7 occupied, Aug 8 free.
test('timed google event occupies nights by date, not shifted', async ({ page }) => {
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
  const cell = (n: string) => cal.locator('div', { hasText: new RegExp(`^${n}$`) }).last();
  const bg = (n: string) => cell(n).evaluate(el => getComputedStyle(el).backgroundImage);
  const bgColor = (n: string) => cell(n).evaluate(el => getComputedStyle(el).backgroundColor);

  // Aug 1 = arrival: occupied afternoon (diagonal gradient, not free stone-100).
  expect(await bg('1')).toContain('gradient');
  // Aug 4 = full occupied night (solid fill via background-color, no gradient image).
  expect(await bg('4')).toBe('none');
  expect(await bgColor('4')).toBe('rgb(254, 226, 226)');
  // Aug 8 = checkout morning: left-half gradient, and still selectable (free night).
  expect(await bg('8')).toContain('gradient');
  await cell('8').click(); // must select as a new arrival (was wrongly blocked before)
  await page.waitForTimeout(150);
  // Selecting Aug 8 makes it the chosen start → black "Váš výběr" background.
  expect(await bgColor('8')).toBe('rgb(41, 37, 36)');
});
