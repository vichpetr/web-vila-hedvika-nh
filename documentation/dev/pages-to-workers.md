# Přechod webu z Cloudflare Pages na Worker

Web dosud běžel v Pages projektu `web-vila-hedvika-nh`. Nově je to Worker
`web-vila-hedvika-nh`. Databáze, R2 i cron worker zůstávají beze změny.

Do kroku 6 návštěvníci nic nepoznají, doména pořád míří na Pages.

## Postup

1. **Vytvořit Worker a připojit repozitář.** Dashboard → Workers & Pages → Create →
   Import a repository → `web-vila-hedvika-nh`.
   - Název `web-vila-hedvika-nh`, root `apps/web`, produkční větev `main`
   - Build command `npm run build:worker`, deploy command `npx wrangler deploy`,
     preview command `npx wrangler preview`
   - Build variables: `NODE_VERSION` = `24.12.0`, `NEXT_PUBLIC_TURNSTILE_SITE_KEY`
     (stejná hodnota jako na Pages, pro produkci i preview)
2. **Nastavit secrets.** Hodnoty z Pages nejdou přečíst, musí se zadat znovu ze správce
   hesel. `FIO_ENCRYPTION_KEY` a `CRON_SECRET` musí být stejné jako u cron workeru, jinak
   nepůjde rozšifrovat token Fio.
   - Produkce (`npx wrangler secret put NÁZEV`): `CRON_SECRET`, `FIO_ENCRYPTION_KEY`,
     `RESEND_API_KEY`, `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`,
     `GOOGLE_SERVICE_ACCOUNT_EMAIL`, `GOOGLE_SERVICE_ACCOUNT_KEY`, `GOOGLE_CALENDAR_ID`,
     `TURNSTILE_SECRET_KEY`
   - Preview (`npx wrangler preview base-config secret put NÁZEV`): totéž s testovacími
     hodnotami; na Pages v preview chyběly `CRON_SECRET` a `FIO_ENCRYPTION_KEY`
3. **Ověřit preview větve** (testovací databáze): rezervace včetně QR kódu a e-mailu,
   administrace, obsazenost z Google Kalendáře. Pro Turnstile přidej adresu preview mezi
   povolené domény widgetu, pro přihlášení její
   `/api/auth/callback/google` do Google Cloud Console.
4. **Sloučit PR.** Pages od té chvíle nový build nesestaví a dál obsluhuje poslední
   funkční verzi. Kroky 5 a 6 proto udělej týž den.
   Hned po sloučení vypni v Pages projektu automatické deploye (Settings → Builds →
   Branch control), jinak bude kontrola „Cloudflare Pages“ padat na každém dalším PR.
5. **Ověřit produkční Worker** na jeho adrese `workers.dev`: `/cs`, `/api/availability`,
   `/robots.txt`. Pozor, pracuje s ostrou databází, takže tam nezkoušej rezervaci.
6. **Přepnout doménu.** Pages projekt → Custom domains → odebrat `www.vila-hedvika.net`,
   hned potom Worker → Settings → Domains & Routes → Add → Custom domain
   `www.vila-hedvika.net`. Mezi tím je web krátce nedostupný. Musí to být Custom domain,
   ne Route: cron worker volá web přes tuhle adresu.
7. **Zkontrolovat produkci:** úvodní stránka, `/api/availability`, přihlášení do
   administrace (ověří i přesměrování z `vila-hedvika.net` na `www`), stažení plateb
   z Fio, rezervační formulář a
   `curl -sD - -o /dev/null https://www.vila-hedvika.net/cs | grep -i '^link'`.
8. **Úklid po týdnu bez potíží:** `workers_dev` ve `wrangler.jsonc` na `false`, smazat
   Transform Rule pro hlavičku `Link` (pokud existuje), smazat Pages projekt a lokální
   pre-commit hook se `scripts/sync-preview-url.mjs`.

## Návrat zpět

Odebrat `www.vila-hedvika.net` z Workeru a přidat ji zpět do Pages projektu. Pages má
poslední verzi před přechodem a stejnou databázi, takže se žádná data neztratí. Proto se
Pages projekt nemaže dřív než v kroku 8.

Chybu v pozdější verzi Workeru vrátí `npx wrangler rollback`.
