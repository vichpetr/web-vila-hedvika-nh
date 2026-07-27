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

  // The whole point of the fix: the timed event occupies nights by DATE, not shifted.
  // Aug 1 = arrival, occupied afternoon (diagonal gradient — before the fix it was free).
  expect(await bg('1')).toContain('gradient');
  // Aug 4 = full occupied night (solid fill via background-color, no gradient image).
  expect(await bg('4')).toBe('none');
  expect(await bgColor('4')).toBe('rgb(254, 226, 226)');
  // Aug 8 = checkout morning: left-half gradient, and NOT blocked (free night — before
  // the fix it was wrongly fully occupied). A free-night day is never cursor-not-allowed.
  expect(await bg('8')).toContain('gradient');
  const aug8Cursor = await cell('8').evaluate(el => getComputedStyle(el).cursor);
  expect(aug8Cursor).not.toBe('not-allowed');
});

// Turnover: you may check out on the day another reservation arrives. Reservation
// Aug 8–14 (arrival Aug 8) leaves the night Aug 7→8 free, so Aug 7 → Aug 8 is bookable.
test('check-out is allowed on another reservation arrival day (turnover)', async ({ page }) => {
  await page.route('**/api/availability', async route => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 1700,
        minDaysBeforeArrival: 0,
        season: { start: '01-01', end: '12-31' },
        occupied: [{ start: '2026-08-08', end: '2026-08-14', status: 'reserved' }],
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

  await cell('7').click();  // arrival (free night)
  await cell('8').click();  // check-out on the Aug 8–14 reservation's arrival day
  // Selection completed → reservation form shows the 7.–8. 8. range (end was accepted).
  await expect(page.getByText('8. 8. 2026').first()).toBeVisible({ timeout: 5000 });
});

// A check-out day that is in the past or inside the min-lead window must NOT look
// bookable (no hover affordance, not-allowed cursor) even though its morning is free.
test('past / too-soon check-out days are not bookable-looking', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-07-27T09:00:00') }); // fix "today" = 27. 7.
  await page.route('**/api/availability', async route => {
    await route.fulfill({
      status: 200, contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 1700,
        minDaysBeforeArrival: 5, // earliest bookable arrival = 1. 8.
        season: { start: '01-01', end: '12-31' },
        occupied: [
          { start: '2026-07-23', end: '2026-07-24', status: 'paid' },      // check-out day 24 = past
          { start: '2026-07-28', end: '2026-07-31', status: 'confirmed' },  // check-out day 31 = too soon
        ],
      }),
    });
  });
  await page.goto('/cs');
  await expect(page.locator('.calendar-month').first()).toBeVisible({ timeout: 10000 });
  const cal = page.locator('.calendar-month').first(); // July 2026 (today = 27.7.)
  const cell = (n: string) => cal.locator('div', { hasText: new RegExp(`^${n}$`) }).last();
  const cursor = (n: string) => cell(n).evaluate(el => getComputedStyle(el).cursor);

  // 31.7. = check-out of the 28–31 stay, but within the 5-day window → not bookable.
  expect(await cursor('31')).toBe('not-allowed');
  // 24.7. = check-out day, but in the past → not bookable.
  expect(await cursor('24')).toBe('not-allowed');
});
