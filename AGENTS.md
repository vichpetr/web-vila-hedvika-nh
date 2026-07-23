# Agent discovery (AI agenti a skenery)

Web vystavuje strojově čitelnou vrstvu pro AI agenty. **Zásada: jen pravdivá metadata** —
nic tu nedeklarujeme, co reálně neexistuje.

## Co je hotové v kódu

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

## ⚠️ Co musíš nastavit ručně: Link hlavičku (Transform Rule)

**Problém:** na Cloudflare Pages **nejde nastavit response hlavičku na SSR stránce z kódu.**
Ověřeno měřením na nasazeném preview:

- `next.config.ts headers()` → **ignorováno** (ani `Vary`, ani `Link` nedorazí)
- `middleware.ts` → hlavičku přepíše odchozí response stránky
- `public/_headers` → platí **jen na statické soubory** (u `.well-known/*` funguje)

Homepage je SSR (kvůli přihlášenému stavu v Navbaru), takže `Link:` hlavičku tam
dostaneme jedině přes Cloudflare. V HTML jsou `<link rel=...>` tagy jako náhrada, ale
skenery hledající *response header* je neuznají.

**Nastavení (2 minuty):**

1. Cloudflare dashboard → doména `vila-hedvika.net` → **Rules → Transform Rules →
   Modify Response Header** → *Create rule*.
2. **When incoming requests match:** `Hostname equals www.vila-hedvika.net`
   (případně přidej `URI Path equals /cs` apod., nebo nech platit všude).
3. **Then:** *Set static* → Header name `Link`, hodnota:

```
</llms.txt>; rel="service-doc", </.well-known/api-catalog>; rel="api-catalog", </.well-known/agent-card.json>; rel="agent-card", </.well-known/mcp/server-card.json>; rel="mcp-server"
```

4. Deploy. Ověř: `curl -sD - -o /dev/null https://www.vila-hedvika.net/cs | grep -i '^link'`

## Co zůstane ve skeneru červené (a je to správně)

- **OAuth/OIDC discovery** — vila nevydává tokeny, jen *používá* Google login pro adminy.
  Publikovat `openid-configuration` by znamenalo lhát agentům o tom, kde se autentizovat.
- **OAuth Protected Resource / auth.md** — MCP server i API vystavují jen veřejná data,
  není co chránit ani kde registrovat agenta.
- **DNS-AID** — DNS SVCB záznamy + DNSSEC, dělá se v DNS, a spec je zatím IETF draft.

Kdyby v budoucnu měli agenti opravdu *rezervovat* jménem hosta, teprve pak dává smysl
OAuth vrstva — a postavila by se doopravdy, ne jako placeholder.

## DNS-AID záznamy (DNS for AI Discovery)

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
