# Vila Hedvika - Projektové instrukce

## Mezinárodní prostředí (i18n)
- **Žádné inline podmínky:** Nikdy nepoužívejte `{lang === 'cs' ? ... : ...}` pro textové řetězce, popisky nebo formátování.
- **Centralizované překlady:** Všechny texty musí být v `apps/web/src/i18n/ui.ts`.
- **Pluralizace:** Používejte indexované klíče (např. `common.night.1`, `common.night.2_4`, `common.night.5_plus`).

## Struktura projektu
- **Aplikace:** Všechny aplikace (web, cron) jsou v adresáři `apps/`.
- **Sdílený kód:** Společné knihovny a schémata jsou v `apps/packages/shared/`.
- **Dokumentace:** Vývojářské kolekce a private data jsou v `documentation/dev/`.

## Standardy a bezpečnost
- **Konfigurace:** Pro lokální vývoj používejte výhradně soubor `.env`. Soubor `.dev.vars` (Wrangler) je ignorován ve prospěch standardního `.env`.
- **Šifrování:** Citlivá data v databázi (např. Fio API Token) jsou šifrována pomocí AES-GCM. Klíč musí mít 32 znaků a je uložen v proměnné `FIO_ENCRYPTION_KEY`.
- **Git integrity:** Build adresáře (`.next`, `.vercel`, `.wrangler`), reporty testů a IDE konfigurace (`.idea`, `.vscode`) se nikdy neverzují.
- **Node.js:** Projekt vyžaduje Node.js >= 24.12.0.
