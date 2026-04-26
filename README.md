# Vila Hedvika - Rezervační Systém

Moderní vícejazyčná (CZ/EN) webová prezentace pro ubytování Vila Hedvika v Nových Hradech. Postaveno na frameworku Astro, hostováno na Cloudflare Pages s integrací na Google Calendar.

## 🚀 Technologie

- **Framework:** Astro 6 (SSR mód)
- **Styling:** Tailwind CSS v4
- **Databáze:** Cloudflare D1 (SQLite)
- **Autentizace:** Google SSO (Arctic/Lucia)
- **Email:** Resend API
- **Kalendář:** Google Calendar API v3

## 🛠️ Nastavení a Nasazení

### 1. Google SSO & Role Management

Tento projekt používá Google SSO pro přístup do administrace.

1.  V [Google Cloud Console](https://console.cloud.google.com/) vytvořte **OAuth 2.0 Client ID** (Web Application).
2.  Přidejte Authorized redirect URI: `http://localhost:4321/api/auth/callback/google` (a produkční verzi).
3.  **Role:** Při prvním přihlášení se uživateli automaticky vytvoří účet s rolí `admin` (lze upravit v `src/pages/api/auth/callback/google.ts`). V budoucnu bude systém rozšířen o moduly pro klienty a správu domácnosti s jemnějším dělením rolí.

### 2. Google Calendar API (Kritické pro funkčnost)

Aby web mohl zobrazovat obsazenost a ukládat rezervace, je nutné nastavit **Service Account**:

1.  V [Google Cloud Console](https://console.cloud.google.com/) vytvořte projekt a povolte **Google Calendar API**.
2.  V sekci **IAM & Admin > Service Accounts** vytvořte nový účet.
3.  V detailu účtu přejděte na kartu **Keys**, vytvořte nový **JSON** klíč a stáhněte si ho.
4.  **Sdílení kalendáře:** Otevřete svůj Google Kalendář, v nastavení konkrétního kalendáře přidejte e-mailovou adresu vašeho Service Accountu (`client_email` z JSONu) a dejte mu práva pro úpravy.

### 2. Cloudflare Pages (Produkce)

V administraci Cloudflare Pages nastavte následující:

- **Build Command:** `npm run build`
- **Build Output:** `dist`
- **Compatibility Flags:** Přidejte `nodejs_compat`.
- **D1 Database Binding:** Propojte databázi s názvem proměnné `DB`.
- **Environment Variables:**
    - `GOOGLE_SERVICE_ACCOUNT_EMAIL`: e-mail z JSON klíče.
    - `GOOGLE_SERVICE_ACCOUNT_KEY`: celý `private_key` z JSON klíče (včetně uvozovek).
    - `GOOGLE_CALENDAR_ID`: ID kalendáře (v nastavení kalendáře u Google).
    - `RESEND_API_KEY`: API klíč ze služby Resend.
    - `SEASON_START`: `04-01` (formát MM-DD).
    - `SEASON_END`: `09-30` (formát MM-DD).

### 3. Lokální vývoj

1.  Nainstalujte závislosti: `npm install`
2.  Vytvořte `.env` (viz `.env.example`) a vložte své klíče.
3.  Spusťte vývojový server: `npm run dev`
    - *Poznámka: Pro plnou emulaci D1 a proměnných doporučujeme `npx astro dev --remote` nebo `npx wrangler pages dev ./dist`.*

## 📁 Struktura projektu

- `src/components/` - Astro komponenty (Kalendář, Formulář, Galerie).
- `src/pages/` - Hlavní trasy (index, i18n varianty).
- `src/pages/api/` - Serverové endpointy pro rezervace a kalendář.
- `src/lib/` - Pomocné funkce pro Google API a D1.
- `src/i18n/` - Slovníky pro překlady.
- `public/images/` - Lokálně uložené fotografie vily.

## 📄 Licence

Všechna práva vyhrazena. Obsah a fotografie podléhají autorskému právu majitele objektu Vila Hedvika.
