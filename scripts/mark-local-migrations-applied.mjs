// Bootstrap for a FRESH local D1 database created from schema.sql: schema.sql already
// contains the full current schema, so every migration in apps/web/migrations/ must be
// recorded as applied — otherwise `wrangler d1 migrations apply` would re-run ALTERs
// against columns that already exist. Run from apps/web (see db:init:local).
import fs from 'fs';
import { execFileSync } from 'child_process';

const files = fs.readdirSync('./migrations').filter(f => /^[\w.-]+\.sql$/.test(f)).sort();
if (files.length === 0) process.exit(0);

const values = files.map(f => `('${f}')`).join(',');
const sql =
  'CREATE TABLE IF NOT EXISTS d1_migrations(' +
  'id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT UNIQUE, ' +
  'applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP); ' +
  `INSERT OR IGNORE INTO d1_migrations (name) VALUES ${values};`;

execFileSync(
  'npx',
  [
    'wrangler', 'd1', 'execute', 'DB',
    '--local',
    '--config', 'wrangler.jsonc',
    '--persist-to', '../../.wrangler',
    '--command', sql,
  ],
  { stdio: 'inherit' },
);
console.log(`✅ Marked ${files.length} migrations as applied on the local DB`);
