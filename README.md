# Vila Hedvika - Monorepo

Stylové ubytování v Nových Hradech u Litomyšle. Tento projekt je postaven jako moderní webová aplikace s automatizovaným párováním plateb.

## Architektura projektu

Projekt využívá strukturu monorepa pro maximální sdílení kódu a snadnou údržbu:

-   **`apps/web`**: Hlavní aplikace v Next.js (na Cloudflare Workers přes OpenNext). Zajišťuje web, administraci a API.
-   **`apps/cron`**: Cloudflare Worker pro automatizované úlohy (odesílání děkovných e-mailů, synchronizace plateb).
-   **`apps/packages/shared`**: Společný kód, Drizzle schémata, e-mailové šablony a utility.
-   **`documentation/dev`**: Nástroje pro vývojáře (HTTP kolekce pro IDEA, soukromé konfigurace).

## Klíčové vlastnosti

*   **Bilingvální web**: Plná podpora češtiny a angličtiny bez inline podmínek v kódu.
*   **Fio Banka Integration**: Automatické stahování bankovních pohybů a párování s rezervacemi na základě Variabilního Symbolu.
*   **Bezpečnost**: API tokeny jsou v databázi uloženy šifrovaně (AES-GCM).
*   **Edge Native**: Celý stack běží na Cloudflare Workers s D1 databází.

## Automatizované úlohy (cron worker)

Triggery jsou definované v `apps/cron/wrangler.jsonc`, obsluha v `apps/cron/src/index.ts`:

| Schedule (UTC) | Co dělá |
|---|---|
| `*/5 * * * *` | Synchronizace plateb z Fio |
| `0 9 * * *` | Děkovné e-maily, sync plateb, payment lifecycle, úklid QR kódů v R2 |
| `15 3 * * 1` | Retence — maže auditní log starší 30 dní a záznamy o e-mailech starší 12 měsíců |

Každou úlohu lze spustit i ručně přes HTTP s `CRON_SECRET`
(`/fio`, `/payment-lifecycle`, `/audit-cleanup`, `/delivery-reports`) na adrese Workeru `workers.dev`, veřejné domény je neobsluhují.

## Instalace a vývoj

1.  **Node.js**: Vyžadována verze **>= 24.12.0**.
2.  **Závislosti**: Instalujte v kořenovém adresáři pomocí `npm install`.
3.  **Konfigurace**: 
    - Zkopírujte `.env.example` do `.env` (pro `next dev`).
    - Pro `wrangler dev` zkopírujte tajné hodnoty navíc do `apps/web/.dev.vars`
      a `apps/cron/.dev.vars` — oba soubory jsou v `.gitignore`.
    - Nastavte `FIO_ENCRYPTION_KEY` (32 znaků) a další API klíče.
4.  **Spuštění**: 
    - `npm run dev:web` - pouze webová aplikace.
    - `npm run dev:all` - web i cron worker současně.
5.  **Databáze**:
    - `npm run db:init:local` (v adresáři `apps/web`) - inicializace lokální D1 databáze.

## Konfigurace vs. secrets

Blok `vars` ve `wrangler.jsonc` je **veřejný** — vypisuje se do build logů
(`wrangler deploy --dry-run`) a je verzovaný v gitu. Patří do něj jen konfigurace,
která smí být vidět: `NODE_VERSION`, `APP_URL`, `GOOGLE_REDIRECT_URI`,
`FIO_BASE_URL`, `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `GOOGLE_PLACE_ID`, `FIRMY_PROFILE_URL`.

Všechno ostatní jsou **secrets** a do `vars` nikdy nesmí:

| Název | web (Worker) | cron (Worker) | K čemu |
|---|:---:|:---:|---|
| `CRON_SECRET` | ✅ | ✅ | Bearer token pro ruční spuštění cron endpointů; **musí být stejný v obou aplikacích** |
| `FIO_ENCRYPTION_KEY` | ✅ | ✅ | AES-GCM klíč (32 znaků) pro Fio API token v DB; **musí být stejný v obou aplikacích** |
| `SMTP_PASSWORD` | ✅ | ✅ | Heslo schránky `noreply@vila-hedvika.net` (Seznam Email Profi), ze které odcházejí e-maily |
| `GOOGLE_CLIENT_SECRET` | ✅ | — | Google SSO pro adminy |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | ✅ | — | Google Calendar API |
| `TURNSTILE_SECRET_KEY` | ✅ | — | Ověření rezervačního formuláře |
| `GOOGLE_API_KEY` | — | ✅ | Google Places (stahování recenzí) |

**Nastavení — `apps/web` (Worker `web-vila-hedvika-nh`).** Produkce a preview mají
secrets oddělené, takže každou hodnotu je nutné nastavit dvakrát:

```bash
cd apps/web
npx wrangler secret put CRON_SECRET
npx wrangler preview base-config secret put CRON_SECRET
npx wrangler secret list
```

Bez `SMTP_PASSWORD` se e-maily neposílají. Každý pokus, i neúspěšný, je v administraci
na stránce Odeslané e-maily (tabulka `email_log`). Stejným heslem se cron jednou za hodinu
přihlásí do schránky odesílatele přes IMAP a podle vrácených zpráv označí nedoručené
e-maily; server je `SMTP_HOST` s `imap.` místo `smtp.`, jiný jde nastavit v `IMAP_HOST`.

Kromě secrets z tabulky potřebuje web i `GOOGLE_CLIENT_ID`,
`GOOGLE_SERVICE_ACCOUNT_EMAIL` a `GOOGLE_CALENDAR_ID`.

`NEXT_PUBLIC_TURNSTILE_SITE_KEY` se vkládá do stránek při buildu, proto patří do
**Settings → Build → Build variables and secrets**, ne mezi runtime secrets. Bez něj
build větve `main` záměrně spadne, protože by rezervační formulář nešel odeslat.

**Nastavení — `apps/cron` (Worker)** přes CLI:

```bash
cd apps/cron
npx wrangler secret put CRON_SECRET
npx wrangler secret list
```

Pozn.: preview varianta workeru (`web-vila-hedvika-nh-cron-preview`) zatím
neexistuje — `wrangler secret put --env preview` na ni skončí chybou
„Worker not found". Secrets pro preview jde nastavit až po prvním
`wrangler deploy --env preview`.

Ověření, že v konfiguraci nezůstala tajná hodnota:

```bash
cd apps/cron && npx wrangler deploy --dry-run
```

Ve výpisu `Your Worker has access to the following bindings` smí být u `vars`
jen veřejná konfigurace; secrets se vypisují jen jako název bez hodnoty.

Preview nemá `APP_URL` — `apps/web/worker.ts` ji odvodí z adresy, na které preview běží.

**Přihlášení přes Google v preview** jde přes jednu společnou adresu
`https://auth.vila-hedvika.net/google-preview` na cron workeru. Google vrátí uživatele
tam a cron worker ho pošle zpět na preview, ze kterého přišel (jméno preview je v parametru
`state`, přesměrovat jde jen na preview tohoto webu). V Google Cloud Console stačí mít mezi
Authorized redirect URIs tuhle jednu adresu, u klienta z `GOOGLE_CLIENT_ID` v preview.

## Deployment

Web i cron nasazuje Cloudflare Workers Builds přímo z GitHubu:
- Větev `main` se nasazuje do produkce (`npx wrangler deploy`).
- Ostatní větve vytvářejí preview (`npx wrangler preview`) s testovací databází a R2.

Nastavení buildu webu: root `apps/web`, build command `npm run build:worker`.
Rollback a obnovu smazaného Workeru popisuje
[documentation/dev/worker-obnova.md](documentation/dev/worker-obnova.md).

## Údržba repozitáře

V repozitáři se **nikdy neverzují**:
- Adresáře `.next`, `.open-next`, `.wrangler`, `.astro`.
- Výsledky testů `test-results`, `playwright-report`.
- Lokální konfigurace `.env`, `.dev.vars` a `http-client.private.env.json`.
- **Jakákoli tajná hodnota** — ani v `vars` ve `wrangler.jsonc` (viz
  [Konfigurace vs. secrets](#konfigurace-vs-secrets)).
