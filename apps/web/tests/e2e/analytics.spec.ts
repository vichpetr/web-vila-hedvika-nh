import { test, expect, type Page } from '@playwright/test';

const ORIGIN = 'https://www.vila-hedvika.net';

/** Measurement runs only on the production host, so serve the tested build under it. */
async function openProduction(page: Page, baseURL: string, path: string) {
  const google: string[] = [];
  await page.context().route(/^https?:\/\//, async (route) => {
    const url = new URL(route.request().url());
    if (url.origin === ORIGIN) {
      return route.fulfill({ response: await route.fetch({ url: `${baseURL}${url.pathname}${url.search}` }) });
    }
    if (/googletagmanager|google-analytics/.test(url.hostname)) {
      google.push(url.href);
      return route.fulfill({ contentType: 'application/javascript', body: '' });
    }
    return route.abort();
  });
  await page.goto(`${ORIGIN}${path}`, { waitUntil: 'domcontentloaded' });
  return google;
}

const events = (page: Page) => page.evaluate(() =>
  (window.dataLayer ?? []).map((item) => Array.from(item as ArrayLike<unknown>)).filter(([type]) => type === 'event'));

test('Google se načte až po souhlasu, adresa je bez tokenu a odvolání smaže cookies', async ({ page, baseURL }) => {
  const google = await openProduction(page, baseURL!, '/cs/rules?token=tajne&utm_source=test');
  const accept = page.getByRole('button', { name: 'Povolit měření' });
  const reject = page.getByRole('button', { name: 'Odmítnout' });
  const settings = page.getByRole('button', { name: 'Nastavení měření' });

  await expect(accept).toBeVisible();
  expect(google).toEqual([]);
  await accept.click();
  await expect.poll(() => google.length).toBe(1);
  // The real tag reacts to 'js' at once: what is set later would not reach the first page view.
  const queue = await page.evaluate(() => (window.dataLayer ?? []).map((item) => Array.from(item as ArrayLike<unknown>)));
  expect(queue.map(([type]) => type)).toEqual(['consent', 'set', 'js', 'config', 'event']);
  expect(queue[1][1]).toMatchObject({ send_page_view: false, page_location: `${ORIGIN}/cs/rules?utm_source=test` });

  await page.locator('footer').getByRole('link', { name: 'Ochrana osobních údajů' }).click();
  await expect(page).toHaveURL(/\/cs\/privacy$/);
  await expect.poll(async () => (await events(page)).length).toBe(2);
  const [first, second] = await events(page);
  expect(first).toEqual(['event', 'page_view', expect.objectContaining({ page_location: `${ORIGIN}/cs/rules?utm_source=test` })]);
  expect(second).toEqual(['event', 'page_view', expect.objectContaining({ page_location: `${ORIGIN}/cs/privacy` })]);

  await page.evaluate(() => { document.cookie = '_ga=test; Path=/'; });
  await settings.click();
  await Promise.all([page.waitForEvent('domcontentloaded'), reject.click()]);
  await expect(settings).toBeVisible();
  await expect(accept).toBeHidden();
  expect(google).toHaveLength(1);
  expect(await page.evaluate(() => document.cookie)).not.toContain('_ga=');
  await page.context().unrouteAll({ behavior: 'ignoreErrors' });
});

test('soukromé stránky a jiné adresy se neměří', async ({ page, baseURL }) => {
  await page.goto('/cs');
  await expect(page.locator('footer')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Povolit měření' })).toBeHidden();
  await openProduction(page, baseURL!, '/cs/email-tracking/neplatny');
  await page.waitForTimeout(1000);
  await expect(page.getByRole('button', { name: 'Povolit měření' })).toBeHidden();
  await page.context().unrouteAll({ behavior: 'ignoreErrors' });
});
