import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';
import { COLOR_SCHEMES, DEFAULT_SCHEME, findScheme, schemeVars } from '../../../packages/shared/src/colorSchemes';

const luminance = (hex: string) => {
  const [r, g, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: string, b: string) => {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
};

test('the website uses the default scheme and offers no choice of colours to guests', async ({ page }) => {
  await page.goto('/cs');
  await expect(page.locator('#home > section')).toHaveCSS('background-color', 'rgb(246, 217, 190)');
  await expect(page.getByRole('button', { name: 'Barvy' })).toHaveCount(0);
});

test('globals.css holds the default scheme and an unknown one falls back to it', () => {
  const css = readFileSync(new URL('../../src/app/globals.css', import.meta.url), 'utf8');
  for (const [name, value] of Object.entries(schemeVars(findScheme(DEFAULT_SCHEME)))) expect(css).toContain(`${name}: ${value};`);
  expect(findScheme('unknown').id).toBe(DEFAULT_SCHEME);
});

for (const { id, colors } of COLOR_SCHEMES) {
  test(`scheme ${id} lists every colour and its texts are readable`, () => {
    expect(Object.keys(colors).sort()).toEqual(Object.keys(COLOR_SCHEMES[0].colors).sort());
    const pairs = [
      [colors['on-surface'], colors.surface],
      [colors['surface-text'], colors.surface],
      [colors['surface-btn'], colors.surface],
      [colors['on-surface-btn'], colors['surface-btn']],
      ['#ffffff', colors.brand],
      [colors.brand, colors.tint],
      [colors['stone-600'], colors.tint],
      [colors['stone-400'], '#ffffff'],
    ];
    for (const [text, background] of pairs) expect(contrast(text, background)).toBeGreaterThanOrEqual(4.5);
  });
}

test('the logo is drawn in the brand colour of the website', async ({ page, request }) => {
  await page.goto('/cs');
  const logo = page.locator('header').getByRole('img', { name: 'Vila Hedvika' });
  await expect(logo).toBeVisible();
  await expect(logo).toHaveCSS('color', 'rgb(143, 63, 21)');
  const [file, id] = (await logo.locator('use').getAttribute('href'))!.split('#');
  expect(await (await request.get(file)).text()).toContain(`id="${id}"`);
});
