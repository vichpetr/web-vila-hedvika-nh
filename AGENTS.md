# Vila Hedvika — pokyny pro agenty

## Project profile

- **Tasks:** Notion databáze „Úkoly – nálezy z kontrol" (Weby / Vila Hedvika — web
  a rezervace). **Bez ID prefixu** — řádek je identifikovaný textovým `Klíč nálezu`
  (např. `bezpecnost/hlavicky-chybi`), ne číslem `XX-NNN`. Commity proto nenesou
  `[TICKET-ID]`, ale Conventional Commits česky + číslo PR
  (`feat: povinný počet osob v rezervačním formuláři (#48)`).
- **Stack:** TypeScript 5.9, Next.js 15 App Router na Cloudflare Workers (OpenNext), React 19, Tailwind 4.
  npm workspaces monorepo: `apps/web` (web + administrace + API), `apps/cron`
  (Cloudflare Worker — plánované úlohy, `/reviews`, `POST /mcp`), `apps/packages/shared`
  (Drizzle schéma, e-mailové šablony, utility). Drizzle ORM, Lucia + Arctic (Google SSO
  pro adminy), SMTP přes nodemailer (e-maily). Node >= 24.12.
- **Database:** Cloudflare D1 — `vila-hedvika-db-prod` a `vila-hedvika-db-preview`
  (+ R2 buckety na QR kódy). Migrace jsou jen dopředné SQL v `apps/web/migrations/`
  a aplikuje je `wrangler d1 migrations` z GitHub Actions
  (`.github/workflows/d1-migrate.yml`): PR do `main` sahající na migrace → preview DB,
  merge do `main` → preview i produkce. **Nikdy `d1 execute --file`** — tím se v červenci
  2026 rozešlo schéma. S každou migrací aktualizuj i `apps/web/schema.sql`.
  Lokálně `npm run db:migrate:local`, čistá DB `npm run db:init:local`.
  Podrobně `documentation/dev/db-migrations.md`.
- **Hosting / deploy:** Cloudflare. Web je Worker `web-vila-hedvika-nh`
  (build přes `@opennextjs/cloudflare`, vstup `apps/web/worker.ts`), cron worker je `web-vila-hedvika-nh-cron`
  s custom domains, každá má jediný účel (`apps/cron/src/hosts.ts`): `mcp.vila-hedvika.net` (MCP pro AI),
  `api.vila-hedvika.net` (recenze) a `auth.vila-hedvika.net` (návrat z Google přihlášení do preview).
  Ruční spouštění úloh jde jen přes adresu `workers.dev`. Nasazuje se automaticky z GitHubu:
  `main` → produkce (`www.vila-hedvika.net`), ostatní větve → Worker Preview nad
  preview databází. Rollback a obnova: `documentation/dev/worker-obnova.md`.
  Každá stránka i route musí mít `export const dynamic = "force-dynamic"`, jinak se
  nastavení z databáze zapeče do buildu.
  Cron worker ručně `npm run deploy --workspace=apps/cron`.
  Secrets se nastavují přes `wrangler secret put` (web i cron) a
  `wrangler preview base-config secret put` (preview webu); seznam názvů je v README, hodnoty nikde v repu.
  Blok `vars` ve `wrangler.jsonc` je veřejný (vypisuje se do build logů) — patří do něj
  jen konfigurace, nikdy tajná hodnota.
- **AI provider(s):** žádný — projekt nevolá LLM. Externí API jsou Google Places
  a Firmy.cz (recenze), Google Calendar a Fio banka (párování platby podle VS).
- **Checks:** rychle `npm run lint`; plně `npm run build:web`
  + `npm run db:init:local --workspace=apps/web` + `npm run test:e2e`
  (Playwright, 9 prohlížečů a zařízení, `.github/workflows/playwright.yml`).
  Typovou kontrolu dělá `next build`. **Unit testy v projektu nejsou, jen E2E** —
  počítej s tím, když úkol chce pokrytí logiky.
- **Must change together:** `apps/web/schema.sql` s každou migrací;
  `apps/web/src/i18n/ui.ts` s každým textem (obě jazykové verze, žádné inline
  `lang === 'cs' ? …`); `src/lib/llms.ts` při změně toho, co web o sobě tvrdí agentům;
  `src/lib/csp.ts` při každé nové cizí doméně (skript, iframe, obrázek, `fetch` z prohlížeče);
  CSP je zatím Report-Only, porušení zapisuje `/api/csp-report` do logu Workeru jako `CSP report`;
  `README.md` při změně secretů nebo cron triggerů; `SEO.md`, `REVIEWS.md` a tabulka
  v Agent discovery níže při změně jejich oblasti. odstavec
  `rules.emailsText` při změně toho, co se o e-mailech ukládá, jak dlouho a s jakým souhlasem;
  `node scripts/render-email-logos.mjs` při změně loga nebo barevných schémat (PNG do e-mailů).
  texty `privacy.*` v `ui.ts` (stránka `/privacy`) při každé změně toho, jaké osobní údaje web
  zpracovává, komu je předává, co měří nebo jaké cookies ukládá; měření a souhlas jsou
  v `src/lib/analytics.ts` a `src/components/Analytics.tsx`.
- **Delivery:** hybrid — oddělená stage neexistuje, `main` = produkce.
  Malé změny projdou po cross-review SAFE; změny ze `Consult before` čekají na konzultaci
  před merge.
- **Merge:** agent — repozitář je privátní na free plánu, ochrana `main` ani auto-merge
  nejsou k dispozici (`allow_auto_merge: false`). Agent merguje (squash) jen přes bránu
  task-runneru: verdikt SAFE na přesné SHA, zelené kontroly, `--match-head-commit`,
  nikdy `--auto` ani `--admin`.
- **Release:** vydání = merge do `main` (Workers Builds); approves agent-small;
  smoke `https://www.vila-hedvika.net/cs` a `/api/availability`; rollback = `wrangler rollback`
  na předchozí verzi Workeru, DB migrace jen dopředu.
- **Consult before:** výchozí seznam (migrace, platby, přihlášení, právo, infrastruktura,
  závislosti, velký rozsah) plus změny secrets a domén, integrace Google Calendar, Fio
  a SMTP a cokoli, co mění cenu, příplatky nebo životní cyklus rezervace.

---

## Agent discovery (AI agenti a skenery)

Web vystavuje strojově čitelnou vrstvu pro AI agenty. **Zásada: jen pravdivá metadata** —
nic tu nedeklarujeme, co reálně neexistuje.

### Co je hotové v kódu

| Co | Kde | Ověřeno na preview |
|---|---|---|
| `llms.txt` (souhrn webu, jediný zdroj pravdy) | `src/lib/llms.ts` + `app/llms.txt/route.ts` | ✅ |
| Markdown pro agenty (`Accept: text/markdown`) | `src/middleware.ts` | ✅ |
| Content-Signal v robots.txt | `app/robots.txt/route.ts` | ✅ |
| `/.well-known/api-catalog` (RFC 9727) | `public/.well-known/` | ✅ |
| `/.well-known/agent-card.json` | `public/.well-known/` | ✅ |
| `/.well-known/agent-skills/index.json` + SKILL.md | `public/.well-known/agent-skills/` | ✅ |
| **Reálný MCP server** (JSON-RPC, 3 tooly) | `shared/src/mcp.ts` + `apps/cron` `POST /mcp` | ✅ |
| `/.well-known/mcp/server-card.json` | `public/.well-known/mcp/` | ✅ |

MCP tooly: `check_availability` → `/api/availability`, `get_reviews` → stejná data jako
`/reviews`, `get_property_info` → `/llms.txt`. Vše veřejné, žádná autentizace.

### Link hlavička

`Link` na `/`, `/cs` a `/en` nastavuje `next.config.ts`. Na Pages to nešlo a hlavičku
musela doplňovat Transform Rule v Cloudflare; na Workeru už potřeba není.
Ověření: `curl -sD - -o /dev/null https://www.vila-hedvika.net/cs | grep -i '^link'`

### Co zůstane ve skeneru červené (a je to správně)

- **OAuth/OIDC discovery** — vila nevydává tokeny, jen *používá* Google login pro adminy.
  Publikovat `openid-configuration` by znamenalo lhát agentům o tom, kde se autentizovat.
- **OAuth Protected Resource / auth.md** — MCP server i API vystavují jen veřejná data,
  není co chránit ani kde registrovat agenta.
- **DNS-AID** — DNS SVCB záznamy + DNSSEC, dělá se v DNS, a spec je zatím IETF draft.

Kdyby v budoucnu měli agenti opravdu *rezervovat* jménem hosta, teprve pak dává smysl
OAuth vrstva — a postavila by se doopravdy, ne jako placeholder.

### DNS-AID záznamy (DNS for AI Discovery)

Dva SVCB záznamy v Cloudflare DNS (zóna `vila-hedvika.net`) + DNSSEC. Pravdivé: index
míří na web s agent-card, `_mcp` na reálný MCP server. **Žádný `_a2a`** — A2A server
neexistuje, záznam by lhal.

Zone-file podoba:

```
_index._agents.vila-hedvika.net. 3600 IN SVCB 1 www.vila-hedvika.net. alpn="h2" port="443"
_mcp._agents.vila-hedvika.net.   3600 IN SVCB 1 mcp.vila-hedvika.net. alpn="mcp" port="443"
```

V Cloudflare dashboardu (DNS → Records → Add record, typ **SVCB**):

| pole | záznam 1 (index) | záznam 2 (MCP) |
|---|---|---|
| Name | `_index._agents` | `_mcp._agents` |
| TTL | 1 h | 1 h |
| Priority | 1 | 1 |
| Target | `www.vila-hedvika.net.` | `mcp.vila-hedvika.net.` |
| Value | `alpn="h2" port="443"` | `alpn="mcp" port="443"` |

Pozn.: `mcp.vila-hedvika.net` je Workers Custom Domain navěšená na cron worker
(obyčejný CNAME na workers.dev by nefungoval — worker musí mít hostname binding).
`alpn="mcp"` je hodnota navržená draftem (zatím neregistrovaná u IANA) — pro
DNS-AID je to zamýšlený zápis. Cesta `/mcp` se v SVCB nepřenáší; klient ji zjistí
z `/.well-known/mcp/server-card.json`.

**DNSSEC** (skener ho vyžaduje): Cloudflare → doména → DNS → Settings → **Enable
DNSSEC** → zobrazený DS záznam vlož u registrátora domény (u Cloudflare Registrar se
propíše sám). Ověření: `dig +short DS vila-hedvika.net` musí vrátit DS záznam.

Ověření záznamů:

```
dig +short SVCB _index._agents.vila-hedvika.net
dig +short SVCB _mcp._agents.vila-hedvika.net
```
