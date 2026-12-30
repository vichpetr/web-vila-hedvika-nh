import { test, expect } from '@playwright/test';

const TRIPS = ['/trips/zamek-nove-hrady', '/trips/toulovcovy-mastale', '/trips/litomysl'];
const [CASTLE, MASTALE, TOWN] = TRIPS;

const pages = [
  { url: '/cs', title: 'Vila Hedvika Nové Hrady | Ubytování Litomyšl a okolí' },
  { url: '/en', title: 'Vila Hedvika Nové Hrady | Holiday house near Litomyšl' },
  { url: '/cs/trips', title: 'Výlety: Toulovcovy maštale, Nové Hrady, Litomyšl | Vila Hedvika' },
  { url: `/cs${CASTLE}`, title: 'Zámek Nové Hrady: zahrady, labyrint a muzea | Vila Hedvika' },
  { url: `/en${CASTLE}`, title: 'Nové Hrady chateau: gardens, maze and museums | Vila Hedvika' },
  { url: `/cs${TOWN}`, title: 'Litomyšl: co vidět a tipy na výlet | Vila Hedvika' },
  { url: `/en${TOWN}`, title: 'Litomyšl: what to see and trip tips | Vila Hedvika' },
  { url: `/cs${MASTALE}`, title: 'Toulovcovy maštale: okruhy a tipy na výlet | Vila Hedvika' },
  { url: `/en${MASTALE}`, title: 'Toulovcovy Maštale: routes and trip tips | Vila Hedvika' },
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

for (const path of TRIPS) {
  test(`${path} is linked from the homepage and the trips page and leads to booking`, async ({ page }) => {
    await page.goto('/cs/trips');
    await expect(page.locator(`a[href="/cs${path}"]`)).toBeVisible();
    await page.goto('/cs');
    await page.locator(`#location a[href="/cs${path}"]`).click();
    await expect(page).toHaveURL(new RegExp(`/cs${path}$`));
    await expect(page.locator('article a[href="/cs#booking"]')).toBeVisible();
  });
}

test('sitemap lists the trip pages in both languages', async ({ request }) => {
  const xml = await (await request.get('/sitemap.xml')).text();
  for (const lang of ['cs', 'en']) {
    for (const path of TRIPS) expect(xml).toContain(`/${lang}${path}</loc>`);
  }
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
