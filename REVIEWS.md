# Recenze (Google + Firmy.cz)

Web umí zobrazit živé recenze ze dvou zdrojů v sekci **„Co říkají naši hosté"** na
domovské stránce (mezi galerií a rezervací). Sekce se zobrazí **jen když jsou nějaké
recenze** — dokud nic nenastavíš, zůstane skrytá a nikde nic nebliká.

## Jak to funguje

Stejný princip jako izodiamant.cz — recenze obsluhuje **samostatný Cloudflare Worker**.
Tady je to **cron worker** (`apps/cron`), který kromě plánovaných úloh (platby, děkovné
e-maily) obsluhuje i veřejný endpoint **`/reviews`**:

- Logika je v `apps/packages/shared/src/reviews.ts` (`buildReviewsData`) — volá Google
  Places API a stahuje HTML widget z Firmy.cz/Mapy.cz, sjednotí je do jednoho tvaru s
  polem `source` (`google` / `firmy`) a přidá odkaz na napsání recenze.
- Cron worker (`apps/cron/src/index.ts`) to vystaví na `GET /reviews` s CORS.
- **Data se necachují až na vyžádání, ale dopředu:** jednou denně (cron `0 9 * * *`)
  se recenze stáhnou a uloží do D1 (tabulka `reviews_cache`). Endpoint `/reviews`
  i MCP nástroj `get_reviews` pak čtou jen z D1 — Google se volá ~30× měsíčně, ne
  jednou za návštěvu. Před D1 je ještě edge cache (Cache API, 6 h). Viz sekce
  „Náklady na Places API" níže.
- Komponenty `Reviews.tsx` a `HeroReviewBadge.tsx` si data načtou z URL v
  **`NEXT_PUBLIC_REVIEWS_API_URL`** a vykreslí je.
- Když některý zdroj není nastavený nebo selže, přeskočí se. Když nejsou žádné recenze,
  sekce i badge zůstanou skryté.

Konfigurace — **tři proměnné na workeru** (`apps/cron`) plus **jedna na webu**:

| Proměnná | Typ | Kde | K čemu |
|---|---|---|---|
| `GOOGLE_PLACE_ID` | veřejná (var) | `apps/cron/wrangler.jsonc` (už vyplněno) | Které místo na Google |
| `FIRMY_PROFILE_URL` | veřejná (var) | `apps/cron/wrangler.jsonc` (už vyplněno) | Profil na Firmy.cz/Mapy.cz |
| `GOOGLE_API_KEY` | **tajná (secret)** | **cron worker** v Cloudflare (encrypted) | Klíč k Places API |
| `NEXT_PUBLIC_REVIEWS_API_URL` | build-time (web) | Workers Builds → Build variables | URL workeru + `/reviews` |

> ⚠️ **Dvě věci musíš nastavit ručně, jinak se recenze nezobrazí:**
> 1. **`GOOGLE_API_KEY`** dej jako *Secret* na **cron worker** (Workers & Pages →
>    `web-vila-hedvika-nh-cron` → Settings → Variables). Pokud jsi ho dřív dal na web
>    (Pages), přesuň ho sem — web už recenze neobsluhuje.
> 2. **`NEXT_PUBLIC_REVIEWS_API_URL`** není potřeba nastavovat: build na Cloudflare
>    Workers Builds (produkce i preview) automaticky používá `https://api.vila-hedvika.net/reviews`
>    (viz `next.config.ts`). Proměnnou nastav jen když chceš URL přebít — je to
>    build-time proměnná, takže po změně web **rebuildni**.

> ⚠️ `GOOGLE_API_KEY` je tajný klíč — **nikdy ho nedávej do `wrangler.jsonc`** (ten je
> v gitu).

---

## 1) Google recenze

### a) Získej Place ID
Firma už má profil na Google Maps (odkaz:
`https://maps.app.goo.gl/uuHsmwkLFtiqAjdA7`). Potřebuješ jeho **Place ID** (tvar
`ChIJ...`):

1. Otevři **Place ID Finder**:
   <https://developers.google.com/maps/documentation/places/web-service/place-id>
2. Do vyhledávacího pole napiš `Vila Hedvika Nové Hrady` a vyber správný pin.
3. Zkopíruj `Place ID` (`ChIJ…`).

### b) Vytvoř API klíč
1. **Google Cloud Console** → <https://console.cloud.google.com/> → vytvoř (nebo vyber)
   projekt.
2. **APIs & Services → Library** → najdi **„Places API"** (klasická, ne „Places API
   (New)") → **Enable**.
3. **APIs & Services → Credentials → Create credentials → API key**.
4. U klíče dej **Edit → Restrict key → API restrictions → Places API**. (Doporučeno,
   ať klíč nejde zneužít jinde.)
5. Places API vyžaduje v projektu **zapnutou fakturaci** (billing). Zobrazování recenzí
   se vejde do bezplatného měsíčního kreditu, ale bez billingu API vrací chybu.

### c) Nastav proměnné
- **`GOOGLE_PLACE_ID`**: už je v `apps/cron/wrangler.jsonc`
  (`ChIJU7TWIxOVDUcRxoClJg7byT0`).
- **`GOOGLE_API_KEY`**: v **Cloudflare dashboard → Workers & Pages →
  `web-vila-hedvika-nh-cron` → Settings → Variables and Secrets** přidej proměnnou
  `GOOGLE_API_KEY`, hodnotu vlož a **označ ji jako *Secret* (encrypt)**. (Pokud jsi ho
  dřív dal na web/Pages, přesuň ho sem — recenze teď obsluhuje cron worker.)

Google Places vrací **max. 5 nejrelevantnějších recenzí** — to je limit Googlu, ne
webu.

---

## 2) Firmy.cz / Mapy.cz recenze

Zdroj je **zapnutý** — profil [13481366](https://www.firmy.cz/detail/13481366-vila-hedvika-nove-hrady.html)
je v `apps/cron/wrangler.jsonc` jako `FIRMY_PROFILE_URL` a jeho recenze se zobrazují
pod labelem „Mapy.cz". Kdyby ses někdy potřeboval vrátit k jinému profilu, uprav tam
URL (formát `…?widget&limit=150`).

---

## 3) Booking.com (jen známka, zadává se ručně)

Známka a počet hodnocení se vyplňují v administraci (Nastavení, klíče `booking_com_rating`
a `booking_com_count`) a zobrazí se v sekci recenzí s odkazem na profil. Nezapočítávají se
do průměru v úvodu ani do JSON-LD. Když jedno z polí chybí, nezobrazí se nic.

**Automatické stahování záměrně není.** Podmínky Booking.com (A15) zakazují číst jejich
stránky roboty, scrapery i AI asistenty a dokumentace Review API uvádí, že recenze z API se
nesmí použít na veřejné stránce. Texty recenzí proto na web nepřebíráme.

---

## 4) Lokální vývoj

Endpoint běží v cron workeru. Spusť ho s vyplněnými proměnnými:

```
cd apps/cron
GOOGLE_PLACE_ID=ChIJU7TWIxOVDUcRxoClJg7byT0 \
GOOGLE_API_KEY=... \
FIRMY_PROFILE_URL="https://www.firmy.cz/detail/13481366-vila-hedvika-nove-hrady.html?widget&limit=150" \
npx wrangler dev --port 8799 --local
```

Rychlý test bez UI: `http://localhost:8799/reviews` vrátí JSON. Pole
`sources.google.error` / `sources.firmy.error` řekne, proč se zdroj případně nenačetl.

Pro celý web lokálně spusť web s `NEXT_PUBLIC_REVIEWS_API_URL=http://localhost:8799/reviews`.

---

## 5) Až budou recenze naživo — doporučení

- **Ověřený Google profil + recenze je pro lokální SEO nejsilnější páka.** Po nasazení
  pošli hostům odkaz na hodnocení.
- Do strukturovaných dat (`LodgingBusiness` JSON-LD v `apps/web/src/lib/business.ts`)
  lze doplnit `aggregateRating`, až budou recenze reálná a ustálená. **Záměrně to tam
  zatím není** — schema.org zakazuje uvádět vymyšlené nebo prázdné hodnocení a Google
  za to penalizuje. Dej vědět, až budou data, a doplním to z ověřeného průměru.
- V `sameAs` (tamtéž) už jsou odkazy na Google Maps, Booking.com a mastale.cz.


---

## 6) Náklady na Places API (proč tam je cache)

Google účtuje pole `rating`, `user_ratings_total` a `reviews` jako **Atmosphere Data**
— nejdražší SKU (řádově $40 / 1000 volání) s volným limitem jen ~1000 volání měsíčně.
Dokud se recenze stahovaly při každém načtení stránky, náklady rostly s návštěvností.

Co to drží dole:

- **Denní refresh + D1 cache** (`refreshReviewsCache`) — jediné plánované místo, které
  volání utratí. ~30 volání měsíčně, bezpečně ve volném limitu.
- **Edge cache** (Cache API, 6 h) před D1 — většina requestů se do workeru ani nedostane.
  Pozor: samotná hlavička `Cache-Control` odpověď workeru **necachuje**, platí jen pro
  prohlížeč; edge cache musí být explicitně přes Cache API.
- **Jeden fetch na stránku** — `apps/web/src/lib/reviews.ts` sdílí promise mezi
  `HeroReviewBadge` a `Reviews`, jinak se stahovalo dvakrát.
- **Jen Atmosphere pole** — `url` se nežádá, šlo o zvlášť účtované Basic Data SKU;
  odkaz na Maps se skládá z Place ID.
- **MCP endpoint `/mcp`** je veřejný a bez autentizace, takže `get_reviews` čte ze
  stejné cache — nejde přes něj utratit Places volání.

**Doporučené pojistky v Google Cloud** (klíč je serverový, referrer restrikce nejdou):

1. **APIs & Services → Places API → Quotas** — nastav denní strop požadavků
   (např. 100/den). Tvrdý limit nákladů, nezávislý na kódu.
2. **API restrictions** na klíči → jen **Places API**.
3. **Billing → Budgets & alerts** — rozpočet s upozorněním na e-mail.
4. Klíč drž jen jako Wrangler *secret* na cron workeru — nikdy v `wrangler.jsonc`,
   nikdy v `NEXT_PUBLIC_*` (to by ho poslalo do prohlížeče).

Migrace `0013_reviews_cache.sql` se aplikuje **automaticky** — workflow
`.github/workflows/d1-migrate.yml` pouští `wrangler d1 migrations apply` na preview DB
už z PR a na produkční po merge do `main`. Ručně nic spouštět netřeba.
