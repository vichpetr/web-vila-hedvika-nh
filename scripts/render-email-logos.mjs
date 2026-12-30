// E-mail clients do not show SVG, so e-mails use a PNG of public/logo-mono.svg for each
// colour scheme. Run after changing the logo or the schemes: node scripts/render-email-logos.mjs
import fs from 'node:fs';
import sharp from 'sharp';
import { COLOR_SCHEMES } from '../apps/packages/shared/src/colorSchemes.ts';

const web = new URL('../apps/web/public/', import.meta.url);
const logo = fs.readFileSync(new URL('logo-mono.svg', web), 'utf8');
fs.mkdirSync(new URL('email/', web), { recursive: true });

for (const { id, colors } of COLOR_SCHEMES) {
  const svg = logo.replaceAll('currentColor', colors['surface-btn']);
  await sharp(Buffer.from(svg), { density: 600 })
    .resize({ width: 444 })
    .png({ palette: true, compressionLevel: 9 })
    .toFile(new URL(`email/logo-${id}.png`, web).pathname);
}
console.log(`Rendered ${COLOR_SCHEMES.length} logos`);
