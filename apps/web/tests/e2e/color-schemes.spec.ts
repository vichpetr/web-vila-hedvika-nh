import { test, expect } from '@playwright/test';

test('switches the colour scheme and keeps it on other pages', async ({ page }) => {
  await page.goto('/cs');
  await page.getByRole('button', { name: 'Barvy' }).click();
  const hero = page.locator('#home > section');

  await page.getByRole('button', { name: 'Fialová', exact: true }).click();
  await expect(hero).toHaveCSS('background-color', 'rgb(70, 48, 92)');
  await expect(page).toHaveURL(/barvy=fialova/);

  await page.goto('/cs/rules');
  await expect(page.locator('.on-surface').first()).toHaveCSS('background-color', 'rgb(70, 48, 92)');
});

test('opens a shared link in its colour scheme', async ({ page }) => {
  await page.goto('/cs?barvy=merunkova');
  await expect(page.locator('#home > section')).toHaveCSS('background-color', 'rgb(246, 217, 190)');
});
