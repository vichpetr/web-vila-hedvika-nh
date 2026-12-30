import { test, expect, type Page } from '@playwright/test';

// The clock sits out of season (April–November) and the lead time is 5 days, so without
// the admin-issued link every day of the current month is blocked.
const mockAvailability = (page: Page) =>
  page.route('**/api/availability*', async route => {
    const hasLink = new URL(route.request().url()).searchParams.get('rt') === 'valid-token';
    // The token-less request goes out first; answer it last to cover the race.
    if (!hasLink) await new Promise(resolve => setTimeout(resolve, 1000));
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify({
        pricePerNight: 1700,
        minDaysBeforeArrival: hasLink ? 0 : 5,
        season: { start: '04-01', end: '11-30' },
        seasonRestricted: !hasLink,
        occupied: [],
      }),
    }).catch(() => {});
  });

const day = (page: Page, n: string) =>
  page.locator('.calendar-month').first().locator('button', { hasText: new RegExp(`^${n}$`) }).last();

test.describe('Admin-issued booking link', () => {
  test.beforeEach(async ({ page }) => {
    await page.clock.setFixedTime(new Date('2026-12-15T09:00:00'));
    await mockAvailability(page);
  });

  test('allows a last-minute out-of-season stay', async ({ page }) => {
    let sentToken: string | undefined;
    await page.route('**/api/booking', async route => {
      sentToken = route.request().postDataJSON().bookingToken;
      await route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ success: true }) });
    });

    await page.goto('/cs?rt=valid-token');
    await expect(day(page, '16')).toBeVisible({ timeout: 10000 });
    await page.waitForTimeout(1500);
    await day(page, '16').click();
    await day(page, '17').click();
    await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();

    const form = page.locator('form');
    await expect(form).toBeVisible();
    await page.fill('#firstName', 'Jan');
    await page.fill('#lastName', 'Novák');
    await page.fill('#email', 'jan.novak@example.com');
    await page.fill('#phone', '+420 777 666 555');
    await page.getByRole('radio', { name: '4 osoby' }).check();
    await form.getByRole('button', { name: 'Potvrdit rezervaci' }).click();

    await expect(page.getByText('Rezervace byla úspěšně odeslána!')).toBeVisible({ timeout: 15000 });
    expect(sentToken).toBe('valid-token');
  });

  test('keeps out-of-season days blocked without the link', async ({ page }) => {
    await page.goto('/cs');
    // Out of season the calendar opens on the first bookable month instead of the current one.
    await expect(page.locator('.calendar-month h4').first()).toHaveText('Duben 2027', { timeout: 10000 });
    await expect(day(page, '28')).toBeEnabled();
    await page.getByRole('button', { name: 'Předchozí měsíc' }).click();
    await expect(day(page, '28')).toHaveAttribute('title', 'Mimo sezónu');
    await expect(day(page, '28')).toBeDisabled();
    await day(page, '28').click({ force: true });
    await expect(page.locator('form')).toHaveCount(0);
  });
});
