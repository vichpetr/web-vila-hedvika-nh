# Databázové migrace (D1)

Migrace se aplikují **automaticky** přes vestavěný systém `wrangler d1 migrations`.
Každá databáze si v tabulce `d1_migrations` eviduje, které soubory už proběhly —
aplikují se vždy jen nové, v pořadí podle názvu.

**Ruční `wrangler d1 execute --file` na migrace nepoužívat.** Přesně tím se v červenci
2026 rozjelo schéma: preview DB neměla migrace 0002 a 0006, produkce neměla 0002.

## Jak přidat migraci

1. Vytvoř nový soubor v `apps/web/migrations/` s číslem o jedna vyšším:
   `000N_kratky_popis.sql` (nebo `cd apps/web && npx wrangler d1 migrations create DB kratky_popis`).
2. Piš jen dopředné změny (ALTER TABLE, INSERT OR IGNORE, …) — rollback neexistuje.
3. Commit + push. Zbytek je automatika:
   - **PR do main** dotýkající se `apps/web/migrations/` → migrace se aplikují na
     **preview** DB (preview deploye tak běží nad aktuálním schématem).
   - **Merge do main** → migrace se aplikují na **preview i produkci**.
   - Ručně jde workflow spustit v GitHub → Actions → „D1 migrations“ → Run workflow.

Workflow: `.github/workflows/d1-migrate.yml`.

## Lokální vývoj

```bash
cd apps/web
npm run db:migrate:local     # aplikuje nové migrace na lokální D1 (.wrangler)
npm run db:init:local        # založení čerstvé lokální DB ze schema.sql
```

`db:init:local` po založení označí všechny existující migrace jako aplikované
(`scripts/mark-local-migrations-applied.mjs`) — `schema.sql` totiž obsahuje už
výsledné schéma. Proto při každé změně schématu **aktualizuj migraci i schema.sql**.

Nouzové ruční spuštění proti remote DB (jen když Actions nejde použít):

```bash
npm run db:migrate:preview
npm run db:migrate:prod
```

## Potřebné GitHub secrets

V repu Settings → Secrets and variables → Actions:

| Secret | Hodnota |
|---|---|
| `CLOUDFLARE_API_TOKEN` | API token s oprávněním **D1: Edit** (My Profile → API Tokens) |
| `CLOUDFLARE_ACCOUNT_ID` | ID účtu (dashboard → Workers & Pages, pravý sloupec) |

## Bootstrap (už proběhl, jen pro záznam)

Obě databáze vznikly před zavedením tohoto systému, proto byla tabulka
`d1_migrations` založena ručně a už aplikované migrace do ní byly zapsány bez
opětovného spuštění:

- `vila-hedvika-db-preview`: 0001–0006 označeny jako aplikované (stav k 23. 7. 2026),
- `vila-hedvika-db-prod`: 0001, 0003, 0004, 0005 označeny; **0002 byla doaplikována
  tímto systémem** (chyběl sloupec `thank_you_sent`), 0006 se aplikuje automaticky
  po merge PR #28.

`schema.sql` zůstává jen jako bootstrap pro úplně novou databázi; průběžné změny
schématu patří výhradně do migrací.
