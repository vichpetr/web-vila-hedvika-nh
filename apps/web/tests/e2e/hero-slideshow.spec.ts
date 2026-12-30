import { test, expect, type Page } from '@playwright/test';

const gallery = (page: Page) => page.getByRole('region', { name: 'Fotky domu a zahrady' });
const current = (page: Page) => gallery(page).locator('button[aria-current="true"]');

test('hero photos change on their own until the guest pauses them', async ({ page }) => {
  await page.clock.install();
  await page.goto('/cs');
  await expect(gallery(page).locator('img')).toHaveCount(5);
  await expect.poll(() => gallery(page).locator('img').evaluateAll(all => all.every(i => (i as HTMLImageElement).complete))).toBe(true);
  await expect(current(page)).toHaveAccessibleName(/^Fotka 1:/);
  await page.clock.runFor(6500);
  await expect(current(page)).toHaveAccessibleName(/^Fotka 2:/);

  await gallery(page).getByRole('button', { name: 'Zastavit střídání fotek' }).click();
  await page.clock.runFor(20000);
  await expect(current(page)).toHaveAccessibleName(/^Fotka 2:/);
});

test('hero photos do not move on their own with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.clock.install();
  await page.goto('/cs');
  await expect(gallery(page).locator('img')).toHaveCount(5);
  await page.clock.runFor(20000);
  await expect(current(page)).toHaveAccessibleName(/^Fotka 1:/);
  await gallery(page).getByRole('button', { name: /^Fotka 3:/ }).click();
  await expect(current(page)).toHaveAccessibleName(/^Fotka 3:/);
});

test('hero shows the season from the settings and the phone for other dates', async ({ page }) => {
  const { season, contactPhone } = await (await page.request.get('/api/availability')).json();
  const date = (day: string) =>
    new Date(`2024-${day}T00:00:00Z`).toLocaleDateString('cs-CZ', { day: 'numeric', month: 'long', timeZone: 'UTC' });
  await page.goto('/cs');
  await expect(page.locator('#home')).toContainText(`od ${date(season.start)} do ${date(season.end)}`);
  await expect(page.locator('#home').getByRole('link', { name: contactPhone })).toBeVisible();
});

for (const [width, height] of [[1366, 768], [1512, 860], [1920, 1200]]) {
  test(`fills a ${width}×${height} window down to the end of the facts strip`, async ({ page }) => {
    await page.setViewportSize({ width, height });
    await page.goto('/cs');
    const strip = await page.locator('#home + div').boundingBox();
    expect(strip!.y + strip!.height).toBeCloseTo(height, 0);
  });
}
