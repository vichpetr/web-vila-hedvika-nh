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

## Instalace a vývoj

1.  **Node.js**: Vyžadována verze **>= 24.12.0**.
2.  **Závislosti**: Instalujte v kořenovém adresáři pomocí `npm install`.
3.  **Konfigurace**: 
    - Zkopírujte `.env.example` do `.env` (soubor `.dev.vars` nepoužívejte).
    - Nastavte `FIO_ENCRYPTION_KEY` (32 znaků) a další API klíče.
4.  **Spuštění**: 
    - `npm run dev:web` - pouze webová aplikace.
    - `npm run dev:all` - web i cron worker současně.
5.  **Databáze**:
    - `npm run db:init:local` (v adresáři `apps/web`) - inicializace lokální D1 databáze.

## Deployment

Aplikace se nasazuje automaticky přes GitHub Actions na Cloudflare Pages/Workers:
- Větev `main` se nasazuje do produkce.
- Ostatní větve vytvářejí preview prostředí.

## Údržba repozitáře

V repozitáři se **nikdy neverzují**:
- Adresáře `.next`, `.vercel`, `.wrangler`, `.astro`.
- Výsledky testů `test-results`, `playwright-report`.
- Lokální konfigurace `.env` a `http-client.private.env.json`.
