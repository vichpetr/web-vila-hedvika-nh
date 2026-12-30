import { test, expect, type Page, type Locator } from '@playwright/test';

async function tabTo(page: Page, target: Locator) {
  for (let i = 0; i < 200; i++) {
    if (await target.evaluate(el => el === document.activeElement)) return;
    await page.keyboard.press('Tab');
  }
  await expect(target).toBeFocused();
}

async function mockAvailability(page: Page, occupied: object[] = []) {
  await page.route('**/api/availability', route => route.fulfill({
    json: {
      pricePerNight: 1700,
      singleNightSurchargePct: 50,
      minDaysBeforeArrival: 0,
      season: { start: '07-01', end: '08-31' },
      occupied,
    },
  }));
}

const day = (page: Page, n: number) =>
  page.locator('.calendar-month').first().getByRole('button', { name: new RegExp(`^${n}\\. července 2026,`) });

test.beforeEach(async ({ page }) => {
  await page.clock.install({ time: new Date('2026-07-01T09:00:00') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await mockAvailability(page);
});

test('completes a reservation using only the keyboard and keeps its summary', async ({ page, browserName, isMobile }) => {
  test.skip(browserName === 'webkit' || isMobile, 'Tab order needs a desktop Chromium/Firefox: WebKit and touch devices do not tab to buttons by default');
  await page.route('**/api/booking', route => route.fulfill({ json: { success: true } }));
  await page.goto('/cs');
  await expect(day(page, 10)).toBeVisible();
  await tabTo(page, day(page, 10));
  await page.keyboard.press('Enter');
  await expect(day(page, 10)).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(day(page, 12)).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(day(page, 11)).toHaveAttribute('aria-pressed', 'true');

  await tabTo(page, page.getByRole('button', { name: 'Pokračovat ke kontaktu' }));
  await page.keyboard.press('Enter');
  await expect(page.getByRole('heading', { name: 'Na koho rezervaci napíšeme?' })).toBeFocused();
  await expect(page.locator('.calendar-month:visible')).toHaveCount(0);
  await tabTo(page, page.getByLabel('Jméno', { exact: false }));
  await page.keyboard.type('Jan');
  await page.keyboard.press('Tab');
  await page.keyboard.type('Novak');
  await page.keyboard.press('Tab');
  await page.keyboard.type('jan@example.com');
  await page.keyboard.press('Tab');
  await page.keyboard.type('+420 777 666 555');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('radio', { name: '1 osoba' })).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByRole('radio', { name: '2 osoby' })).toBeChecked();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('checkbox', { name: /Souhlasím, aby Vila Hedvika/ })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Více v podmínkách' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Potvrdit rezervaci' })).toBeFocused();
  const request = page.waitForRequest('**/api/booking');
  await page.keyboard.press('Enter');
  expect((await request).postDataJSON()).toMatchObject({
    firstName: 'Jan', lastName: 'Novak', email: 'jan@example.com',
    phone: '+420 777 666 555', guests: 2, dateFrom: '2026-07-10', dateTo: '2026-07-13',
    lang: 'cs', openTrackingConsent: false,
  });

  const confirmation = page.getByRole('region', { name: /Rezervace byla úspěšně odeslána/ });
  await expect(confirmation).toBeFocused();
  await page.clock.fastForward(6000);
  await expect(confirmation).toBeVisible();
  await expect(confirmation).toContainText('Příjezd: 10. 7. 2026');
  await expect(confirmation).toContainText('Odjezd: 13. 7. 2026');
  await expect(confirmation).toContainText('3 noci');
  await expect(confirmation).toContainText(/Celková cena: 5\s100 Kč/);
  await expect(page.locator('form')).toHaveCount(0);
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Nová rezervace' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(confirmation).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Ověřit dostupnost' })).toBeFocused();
  await day(page, 10).click();
  await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  await expect(page.locator('#firstName')).toHaveValue('');
  await expect(page.locator('#guests input:checked')).toHaveCount(0);
});

test('announces field errors and focuses the first invalid field', async ({ page }) => {
  await page.goto('/cs');
  await day(page, 10).click();
  await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  await page.getByRole('button', { name: 'Potvrdit rezervaci' }).click();
  await expect(page.locator('#firstName')).toBeFocused();
  for (const field of ['firstName', 'lastName', 'email', 'phone', 'guests']) {
    await expect(page.locator(`#${field}`)).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator(`#${field}`)).toHaveAttribute('aria-describedby', `${field}-error`);
    await expect(page.locator(`#${field}-error`)).toBeVisible();
    expect(await page.locator(`#${field}-error`).evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(12);
  }
  for (const [field, value] of Object.entries({ firstName: 'given-name', lastName: 'family-name', email: 'email', phone: 'tel' })) {
    await expect(page.locator(`#${field}`)).toHaveAttribute('autocomplete', value);
  }
  await expect(page.locator('#phone')).toHaveAttribute('inputmode', 'tel');
});

test('opens a modal dialog, closes it with Escape and restores focus to the selected day', async ({ page, browserName, isMobile }) => {
  test.skip(browserName === 'webkit' || isMobile, 'Tab order needs a desktop Chromium/Firefox: WebKit and touch devices do not tab to buttons by default');
  await mockAvailability(page, [
    { start: '2026-07-11', end: '2026-07-12', status: 'pending' },
    { start: '2026-07-20', end: '2026-07-22', status: 'confirmed' },
  ]);
  await page.goto('/cs');
  await expect(day(page, 11)).toBeDisabled();
  await expect(day(page, 11)).toHaveAccessibleName('11. července 2026, Čeká na potvrzení');
  await expect(day(page, 11).locator('svg')).toBeVisible();
  await expect(day(page, 20)).toBeDisabled();
  expect(await day(page, 20).evaluate(el => getComputedStyle(el).textDecorationLine)).toContain('line-through');
  await day(page, 10).click();
  await tabTo(page, day(page, 12));
  await page.keyboard.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Upozornění' });
  const close = dialog.getByRole('button', { name: 'Rozumím' });
  await expect(dialog).toBeVisible();
  expect(await dialog.evaluate(el => el.matches(':modal'))).toBe(true);
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(day(page, 13)).not.toBeFocused();
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(day(page, 12)).toBeFocused();
});

test('shows one month on mobile with 44px day targets and respects reduced motion', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/cs');
  await expect(page.locator('.calendar-month:visible')).toHaveCount(1);
  const box = await day(page, 10).boundingBox();
  expect(box!.width).toBeGreaterThanOrEqual(44);
  expect(box!.height).toBeGreaterThanOrEqual(44);
  expect(await page.locator('.calendar-month').first().evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
  await day(page, 10).click(); // the summary fades in only without reduced motion
  await expect(page.locator('.animate-fade-in')).toHaveCount(1);
  for (const el of await page.locator('.animate-fade-in').all()) {
    expect(await el.evaluate(node => getComputedStyle(node).animationName)).toBe('none');
  }
  await page.setViewportSize({ width: 767, height: 844 });
  await expect(page.locator('.calendar-month:visible')).toHaveCount(1);
  await page.setViewportSize({ width: 768, height: 1024 });
  await expect(page.locator('.calendar-month:visible')).toHaveCount(2);
  const desktopBox = await day(page, 10).boundingBox();
  expect(desktopBox!.width).toBeGreaterThanOrEqual(44);
});

test('keeps the contact details when the guest goes back to change the dates', async ({ page }) => {
  await page.goto('/cs');
  await day(page, 10).click();
  await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  await page.fill('#firstName', 'Jan');
  await page.getByRole('button', { name: 'Změnit termín' }).filter({ visible: true }).click();
  await expect(page.locator('form')).toBeHidden();
  await expect(page.getByRole('heading', { name: 'Ověřit dostupnost' })).toBeFocused();
  await expect(day(page, 10)).toHaveAttribute('aria-pressed', 'true');
  await day(page, 13).click();
  await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  await expect(page.locator('#firstName')).toHaveValue('Jan');
  await expect(page.getByText('14. 7. 2026').filter({ visible: true })).toBeVisible();
});

test('keeps the chosen number of guests readable under the cursor', async ({ page, isMobile }) => {
  test.skip(isMobile, 'Hover needs a mouse');
  await page.goto('/cs');
  await day(page, 10).click();
  await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  const five = page.getByRole('radio', { name: '5 osob' });
  await five.check();
  await five.hover();
  const cell = page.locator('#guests span', { hasText: '5' });
  await expect(cell).toHaveCSS('background-color', 'rgb(143, 63, 21)');
  await expect(cell).toHaveCSS('color', 'rgb(255, 255, 255)');
});

test('shows the confirmation even when the guest returns to the calendar while sending', async ({ page }) => {
  let finish = () => {};
  const waiting = new Promise<void>(resolve => { finish = resolve; });
  await page.route('**/api/booking', async route => {
    await waiting;
    await route.fulfill({ json: { success: true } });
  });
  await page.goto('/cs');
  await day(page, 10).click();
  await page.getByRole('button', { name: 'Pokračovat ke kontaktu' }).click();
  await page.fill('#firstName', 'Jan');
  await page.fill('#lastName', 'Novák');
  await page.fill('#email', 'jan@example.com');
  await page.fill('#phone', '+420 777 123 456');
  await page.getByRole('radio', { name: '2 osoby' }).check({ force: true });
  await page.getByRole('button', { name: 'Potvrdit rezervaci' }).click();
  await page.getByRole('button', { name: 'Změnit termín' }).filter({ visible: true }).click();
  await expect(page.locator('form')).toBeHidden();
  finish();
  await expect(page.getByRole('region', { name: /Rezervace byla úspěšně odeslána/ })).toBeVisible();
});
