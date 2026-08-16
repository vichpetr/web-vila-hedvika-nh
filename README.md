# Vila Hedvika - Monorepo

Stylové ubytování v Nových Hradech u Litomyšle. Tento projekt je postaven jako moderní webová aplikace s automatizovaným párováním plateb.

## Architektura projektu

Projekt využívá strukturu monorepa pro maximální sdílení kódu a snadnou údržbu:

-   **`apps/web`**: Hlavní aplikace v Next.js (Edge Runtime). Zajišťuje web, administraci a API.
-   **`apps/cron`**: Cloudflare Worker pro automatizované úlohy (odesílání děkovných e-mailů, synchronizace plateb).
-   **`apps/packages/shared`**: Společný kód, Drizzle schémata, e-mailové šablony a utility.
-   **`documentation/dev`**: Nástroje pro vývojáře (HTTP kolekce pro IDEA, soukromé konfigurace).

## Klíčové vlastnosti

*   **Bilingvální web**: Plná podpora češtiny a angličtiny bez inline podmínek v kódu.
*   **Fio Banka Integration**: Automatické stahování bankovních pohybů a párování s rezervacemi na základě Variabilního Symbolu.
*   **Bezpečnost**: API tokeny jsou v databázi uloženy šifrovaně (AES-GCM).
*   **Edge Native**: Celý stack běží na Cloudflare Pages a Workers s D1 databází.

## Automatizované úlohy (cron worker)

Triggery jsou definované v `apps/cron/wrangler.jsonc`, obsluha v `apps/cron/src/index.ts`:

| Schedule (UTC) | Co dělá |
|---|---|
| `*/5 * * * *` | Synchronizace plateb z Fio |
| `0 9 * * *` | Děkovné e-maily, sync plateb, payment lifecycle, úklid QR kódů v R2 |
| `15 3 * * 1` | Retence auditního logu — maže záznamy starší 30 dní |

Každou úlohu lze spustit i ručně přes HTTP s `CRON_SECRET`
(`/fio`, `/payment-lifecycle`, `/audit-cleanup`).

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
`FIO_BASE_URL`, `GOOGLE_PLACE_ID`, `FIRMY_PROFILE_URL`.

Všechno ostatní jsou **secrets** a do `vars` nikdy nesmí:

| Název | web (Pages) | cron (Worker) | K čemu |
|---|:---:|:---:|---|
| `CRON_SECRET` | ✅ | ✅ | Bearer token pro ruční spuštění cron endpointů; **musí být stejný v obou aplikacích** |
| `FIO_ENCRYPTION_KEY` | ✅ | ✅ | AES-GCM klíč (32 znaků) pro Fio API token v DB; **musí být stejný v obou aplikacích** |
| `RESEND_API_KEY` | ✅ | ✅ | Odesílání e-mailů |
| `GOOGLE_CLIENT_SECRET` | ✅ | — | Google SSO pro adminy |
| `GOOGLE_SERVICE_ACCOUNT_KEY` | ✅ | — | Google Calendar API |
| `TURNSTILE_SECRET_KEY` | ✅ | — | Ověření rezervačního formuláře |
| `GOOGLE_API_KEY` | — | ✅ | Google Places (stahování recenzí) |

**Nastavení — `apps/web` (Pages projekt `web-vila-hedvika-nh`).** Pozor: název
Pages projektu **není** `name` ve `wrangler.jsonc` (tam je `vila-hedvika-nh`) —
je potřeba ho uvést explicitně. Prostředí `production` a `preview` mají secrets
oddělené, takže každou hodnotu je nutné nastavit dvakrát:

```bash
npx wrangler pages secret put CRON_SECRET --project-name web-vila-hedvika-nh
npx wrangler pages secret put CRON_SECRET --project-name web-vila-hedvika-nh --env preview
```

Alternativně dashboard → Workers & Pages → `web-vila-hedvika-nh` → Settings →
**Variables and Secrets** → typ **Secret**. Po uložení je nutný nový deploy —
běžící produkce novou hodnotu sama nenačte.

Přehled aktuálně nastavených secretů:

```bash
npx wrangler pages secret list --project-name web-vila-hedvika-nh
npx wrangler pages secret list --project-name web-vila-hedvika-nh --env preview
```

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

Pozn.: `scripts/sync-preview-url.mjs` (volaný z pre-commit hooku) tyto soubory
přepisuje přes `JSON.parse`/`JSON.stringify` — proto ve `wrangler.jsonc`
nepoužívej komentáře a do skriptu nikdy nepřidávej zápis tajných hodnot.

## Deployment

Aplikace se nasazuje automaticky přes GitHub Actions na Cloudflare Pages/Workers:
- Větev `main` se nasazuje do produkce.
- Ostatní větve vytvářejí preview prostředí.

## Údržba repozitáře

V repozitáři se **nikdy neverzují**:
- Adresáře `.next`, `.vercel`, `.wrangler`, `.astro`.
- Výsledky testů `test-results`, `playwright-report`.
- Lokální konfigurace `.env`, `.dev.vars` a `http-client.private.env.json`.
- **Jakákoli tajná hodnota** — ani v `vars` ve `wrangler.jsonc` (viz
  [Konfigurace vs. secrets](#konfigurace-vs-secrets)).
