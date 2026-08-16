// Sync preview URLs into wrangler.jsonc (run from the pre-commit hook).
//
// Two constraints on what this script may write:
//   1. Only PUBLIC config. `vars` is committed and printed in build logs
//      (`wrangler deploy --dry-run`), so secrets — CRON_SECRET,
//      FIO_ENCRYPTION_KEY, API keys — must never be written here; they live in
//      Wrangler secrets (see README, "Konfigurace vs. secrets").
//   2. No comments in wrangler.jsonc. This script round-trips the files through
//      JSON.parse/JSON.stringify, so `//` comments both break the parse and get
//      dropped on write.
import fs from 'fs';
import { execSync } from 'child_process';

const CONFIG_PATHS = ['./apps/web/wrangler.jsonc', './apps/cron/wrangler.jsonc'];
const BASE_DOMAIN = 'web-vila-hedvika-nh.pages.dev';

try {
  // 1. Get current branch name
  const branch = execSync('git rev-parse --abbrev-ref HEAD').toString().trim();
  
  // 2. Format branch for Cloudflare URL (lowercase, alphanumeric/hyphens only).
  // Cloudflare Pages truncates the branch alias to 28 characters — without the same
  // truncation here, GOOGLE_REDIRECT_URI points to a non-existent host and Google
  // rejects the login with redirect_uri_mismatch.
  const cleanBranch = branch.toLowerCase()
    .replace(/[^a-z0-9]/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 28)
    .replace(/-+$/, '');

  for (const configPath of CONFIG_PATHS) {
    if (!fs.existsSync(configPath)) continue;

    // 3. Read and parse wrangler.jsonc
    const content = fs.readFileSync(configPath, 'utf8');
    const config = JSON.parse(content);

    // Initialize structures
    if (!config.vars) config.vars = {};
    if (!config.env) config.env = {};
    if (!config.env.preview) config.env.preview = {};
    if (!config.env.preview.vars) config.env.preview.vars = {};

    // 5. Handle URL Synchronization
    if (cleanBranch === 'main' || cleanBranch === 'master') {
      const prodBase = 'https://www.vila-hedvika.net';
      const redirectUrl = 'https://vila-hedvika.net/api/auth/callback/google';
      
      config.env.preview.vars.GOOGLE_REDIRECT_URI = redirectUrl;
      config.env.preview.vars.APP_URL = prodBase;

      console.log(`✅ Updated ${configPath} with Production URLs for branch: ${cleanBranch}`);
    } else {
      const previewBase = `https://${cleanBranch}.${BASE_DOMAIN}`;
      const redirectUrl = `${previewBase}/api/auth/callback/google`;
      
      config.env.preview.vars.GOOGLE_REDIRECT_URI = redirectUrl;
      config.env.preview.vars.APP_URL = previewBase;

      console.log(`✅ Updated ${configPath} with Preview URL: ${redirectUrl}`);
      console.log(`✅ Updated ${configPath} with APP_URL: ${previewBase}`);
    }

    // 6. Write back to file
    fs.writeFileSync(configPath, JSON.stringify(config, null, 2) + '\n');
    
    // 7. Stage the change for the current commit
    execSync(`git add ${configPath}`);
  }

} catch (error) {
  console.error('❌ Failed to sync preview URLs:', error.message);
}
