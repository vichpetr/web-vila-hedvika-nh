import { test, expect, type Page } from '@playwright/test';

const review = (author: string, date: string, text: string, rating = 5) => ({
  id: `google-${date}`, source: 'google', author, date, text, rating,
});

const long = 'Krásný a čistý dům, skvělá domluva a kousek do skal i na zámek. Určitě doporučujeme všem.';

async function openWith(page: Page, reviews: object[]) {
  await page.route('**/reviews', (route) => route.fulfill({
    json: {
      reviews,
      writeReviewUrl: 'https://example.com/google',
      mapyReviewUrl: 'https://example.com/mapy',
      sources: { google: { rating: 4.7, count: reviews.length } },
    },
    headers: { 'access-control-allow-origin': '*' },
  }));
  await page.goto('/cs');
  await expect(page.locator('#reviews article').first()).toBeVisible();
}

test('the newest longer review leads and ratings without a comment come last', async ({ page }) => {
  await openWith(page, [
    review('Krátká', '2026-08-01', 'Krásný dům.'),
    review('Dlouhá', '2026-07-01', long),
    review('Bez textu', '2018-08-01', '', 4),
  ]);
  const section = page.locator('#reviews');
  await expect(section.locator('article')).toHaveCount(3);
  await expect(section.locator('article').first()).toContainText('Dlouhá');
  await expect(section.locator('article').last()).toContainText('Bez textu');
  await expect(section.locator('article').last()).toContainText('Hodnocení bez komentáře');
  await expect(section).toContainText('4,7 z 5, 3 hodnocení na Google');
  await expect(section.getByRole('link', { name: 'Mapy.cz' })).toHaveAttribute('href', 'https://example.com/mapy');
});

test('further reviews open on demand', async ({ page }) => {
  await openWith(page, [1, 2, 3, 4, 5].map((n) => review(`Host ${n}`, `2026-0${n}-01`, long)));
  const articles = page.locator('#reviews article');
  await expect(articles).toHaveCount(3);
  await page.getByRole('button', { name: 'Zobrazit další recenze' }).click();
  await expect(articles).toHaveCount(5);
});

test('the button for further reviews shares one row with the review links', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await openWith(page, [1, 2, 3, 4].map((n) => review(`Host ${n}`, `2026-0${n}-01`, long)));
  const more = await page.getByRole('button', { name: 'Zobrazit další recenze' }).boundingBox();
  const google = await page.locator('#reviews').getByRole('link', { name: 'Google', exact: true }).last().boundingBox();
  expect(more!.y).toBeLessThan(google!.y + google!.height);
  expect(more!.y + more!.height).toBeGreaterThan(google!.y);
});
