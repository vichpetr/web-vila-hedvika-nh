# Obnova a rollback webového Workeru

Web běží jako Cloudflare Worker `web-vila-hedvika-nh`. Dřívější Pages projekt se stejným
názvem je smazaný, vrátit se na něj nejde.

## Chyba v nové verzi

`npx wrangler rollback` v `apps/web` vrátí předchozí verzi Workeru. Databázi nevrací, takže
po migraci schématu ověř, že starší kód s novým schématem funguje.

## Smazaný Worker

Smazáním zmizí kód, secrets, napojení na GitHub i doména. Databáze D1, úložiště R2 a cron
worker zůstanou.

1. **Vytvořit Worker a připojit repozitář.** Dashboard → Workers & Pages → Create →
   Import a repository → `web-vila-hedvika-nh`.
   - Název `web-vila-hedvika-nh`, root `/apps/web`, produkční větev `main`
   - Build command `npm run build:worker`, deploy command `npx wrangler deploy`
   - Build variables: `NODE_VERSION` = `24.12.0` a `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
     (produkce: site key widgetu `vila-hedvika.net` z dashboardu Turnstile, preview:
     testovací `1x00000000000000000000AA`)

   - Ostatní větve mají vlastní nastavení, produkční se do něj nepřenese: Settings →
     Builds → Previews Base. Vyplň znovu root, build command a build variables,
     preview command je `npx wrangler preview`. S prázdným build commandem preview spadne.

   Build variables se vkládají do kódu při sestavení, po jejich změně spusť build znovu.
2. **Vložit secrets.** Smazané hodnoty nejdou přečíst, ber je ze správce hesel. Všechny
   musí mít typ Secret, protože proměnné typu Text smaže další nasazení.
   - Produkce: `CRON_SECRET`, `FIO_ENCRYPTION_KEY`, `SMTP_PASSWORD`, `GOOGLE_CLIENT_ID`,
     `GOOGLE_CLIENT_SECRET`, `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_KEY`,
     `GOOGLE_CALENDAR_ID`, `TURNSTILE_SECRET_KEY`
   - Preview (`npx wrangler preview base-config secret put NÁZEV`): totéž s testovacími
     hodnotami a bez `SMTP_PASSWORD`, aby preview neposílala e-maily

   `CRON_SECRET` a `FIO_ENCRYPTION_KEY` musí být stejné jako u cron workeru. Po změně
   `FIO_ENCRYPTION_KEY` ulož v administraci znovu token Fio a vytvoř nové rezervační odkazy.
   Bez `CRON_SECRET` může denní kontrolu plateb spustit kdokoli.
3. **Připojit doménu.** Až je nasazený kód z `main`: Worker → Settings → Domains & Routes →
   Add → Custom domain `www.vila-hedvika.net`. Musí to být Custom domain, ne Route, protože
   cron worker volá web přes tuhle adresu.
4. **Zkontrolovat produkci:** úvodní stránka, `/api/availability`, přihlášení do
   administrace (ověří i přesměrování z `vila-hedvika.net` na `www`) a zkušební rezervace
   přes odkaz z administrace včetně e-mailů a zápisu do Google Kalendáře.

Některé DNS servery si až 30 minut pamatují, že doména neexistuje. Mezitím web funguje na
adrese `workers.dev`, která pracuje s ostrou databází.
