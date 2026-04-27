import fs from 'fs';
import { execSync } from 'child_process';

const CONFIG_PATH = './wrangler.jsonc';
const BASE_DOMAIN = 'web-vila-hedvika-nh.pages.dev';

try {
  // 1. Get current branch name
  const branch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
  
  // 2. Format branch for Cloudflare URL (lowercase, alphanumeric/hyphens only)
  const cleanBranch = branch.toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');

  // 3. Read and parse wrangler.jsonc
  const content = fs.readFileSync(CONFIG_PATH, 'utf8');
  const config = JSON.parse(content);

  // Initialize structures
  if (!config.vars) config.vars = {};
  if (!config.env) config.env = {};
  if (!config.env.preview) config.env.preview = {};
  if (!config.env.preview.vars) config.env.preview.vars = {};

  // 4. Handle Production (Main)
  const prodUrl = `https://${BASE_DOMAIN}/api/auth/callback/google`;
  config.vars.GOOGLE_REDIRECT_URI = prodUrl;

  // 5. Handle Preview (Feature branches)
  if (cleanBranch !== 'main') {
    const previewUrl = `https://${cleanBranch}.${BASE_DOMAIN}/api/auth/callback/google`;
    config.env.preview.vars.GOOGLE_REDIRECT_URI = previewUrl;
    console.log(`✅ Updated wrangler.jsonc with Preview URL: ${previewUrl}`);
  } else {
    console.log(`✅ Updated wrangler.jsonc with Production URL: ${prodUrl}`);
  }

  // 6. Write back to file
  fs.writeFileSync(CONFIG_PATH, JSON.stringify(config, null, 2) + '\n');
  
  // 7. Stage the change for the current commit
  execSync(`git add ${CONFIG_PATH}`);

} catch (error) {
  console.error('❌ Failed to sync preview URL:', error.message);
}
