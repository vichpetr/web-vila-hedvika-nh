import { test, expect } from '@playwright/test';

const PATH = '/trips/toulovcovy-mastale';

const pages = [
  { url: '/cs', title: 'Vila Hedvika Nové Hrady | Ubytování Litomyšl a okolí' },
  { url: '/en', title: 'Vila Hedvika Nové Hrady | Holiday house near Litomyšl' },
  { url: '/cs/trips', title: 'Výlety: Toulovcovy maštale, Nové Hrady, Litomyšl | Vila Hedvika' },
  { url: `/cs${PATH}`, title: 'Toulovcovy maštale: okruhy a tipy na výlet | Vila Hedvika' },
  { url: `/en${PATH}`, title: 'Toulovcovy Maštale: routes and trip tips | Vila Hedvika' },
];

for (const { url, title } of pages) {
  test(`${url} has its own title, description, canonical and one h1`, async ({ page }) => {
    await page.goto(url);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /\S/);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', new RegExp(`${url}$`));
    await expect(page.locator('h1')).toHaveCount(1);
  });
}

test('Maštale page is linked from the homepage and leads to booking', async ({ page }) => {
  await page.goto('/cs');
  await page.locator(`#location a[href="/cs${PATH}"]`).click();
  await expect(page).toHaveURL(new RegExp(`/cs${PATH}$`));
  await expect(page.locator('article a[href="/cs#booking"]')).toBeVisible();
});

test('sitemap lists the Maštale page in both languages', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const lang of ['cs', 'en']) expect(xml).toContain(`/${lang}${PATH}</loc>`);
});

test('social profiles are linked in the footer and listed in sameAs', async ({ page }) => {
  await page.goto('/cs');
  const profiles = {
    Facebook: 'https://www.facebook.com/profile.php?id=61598228758689',
    Instagram: 'https://www.instagram.com/vilahedvika.novehrady/',
  };
  const jsonLd = (await page.locator('script[type="application/ld+json"]').allTextContents()).join('');
  for (const [name, url] of Object.entries(profiles)) {
    await expect(page.locator('footer').getByRole('link', { name })).toHaveAttribute('href', url);
    expect(jsonLd).toContain(url);
  }
});
