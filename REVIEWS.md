# Recenze (Google + Firmy.cz)

Web umí zobrazit živé recenze ze dvou zdrojů v sekci **„Co říkají naši hosté"** na
domovské stránce (mezi galerií a rezervací). Sekce se zobrazí **jen když jsou nějaké
recenze** — dokud nic nenastavíš, zůstane skrytá a nikde nic nebliká.

## Jak to funguje

- Data servíruje edge API route **`/api/reviews`** (soubor
  `apps/web/src/app/api/reviews/route.ts`). Volá Google Places API a stahuje HTML
  widget z Firmy.cz, sjednotí je do jednoho tvaru s polem `source` (`google` / `firmy`)
  a výsledek cachuje na 1 hodinu.
- Komponenta `Reviews.tsx` si data načte z `/api/reviews` a vykreslí je. Je to
  **stejný princip jako na izodiamant.cz**, jen bez samostatného workeru — tenhle web
  běží na edge, takže recenze obslouží přímo API route (žádný druhý worker k nasazení,
  žádné CORS, žádná veřejná `NEXT_PUBLIC_` proměnná).
- Když některý zdroj není nastavený nebo selže, prostě se přeskočí. Když selžou oba,
  sekce se nezobrazí.

Konfigurace jsou **tři proměnné**. Žádná z nich není potřeba při buildu — všechny se
čtou za běhu, takže je stačí nastavit v Cloudflare a případně redeploynout.

| Proměnná | Typ | Kde | K čemu |
|---|---|---|---|
| `GOOGLE_PLACE_ID` | veřejná (var) | `apps/web/wrangler.jsonc` **nebo** Pages dashboard | Které místo na Google |
| `GOOGLE_API_KEY` | **tajná (secret)** | **jen** Pages dashboard (encrypted) | Klíč k Places API |
| `FIRMY_PROFILE_URL` | veřejná (var) | `apps/web/wrangler.jsonc` **nebo** Pages dashboard | Profil na Firmy.cz |

> ⚠️ `GOOGLE_API_KEY` je tajný klíč — **nikdy ho nedávej do `wrangler.jsonc`** (ten je
> v gitu). Patří výhradně do Cloudflare Pages jako *encrypted* proměnná.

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
- **`GOOGLE_PLACE_ID`**: vlož `ChIJ…` do `apps/web/wrangler.jsonc` (řádek
  `"GOOGLE_PLACE_ID": ""`) **nebo** do Pages dashboardu.
- **`GOOGLE_API_KEY`**: v **Cloudflare dashboard → Workers & Pages →
  `web-vila-hedvika-nh` → Settings → Variables and Secrets** přidej proměnnou
  `GOOGLE_API_KEY`, hodnotu vlož a **označ ji jako *Secret* (encrypt)**. Přidej ji do
  **Production** i **Preview**, pokud chceš recenze i na preview.

Google Places vrací **max. 5 nejrelevantnějších recenzí** — to je limit Googlu, ne
webu.

---

## 2) Firmy.cz recenze

Firma **zatím nemá profil na Firmy.cz**, takže tenhle zdroj je vypnutý
(`FIRMY_PROFILE_URL` je prázdné) a nic se neděje. Až profil vznikne:

1. Otevři profil firmy na Firmy.cz a zkopíruj jeho URL, např.
   `https://www.firmy.cz/detail/XXXXXXX-vila-hedvika-nove-hrady.html`.
2. Přidej na konec `?widget&limit=150` (widget = odlehčené HTML, které umíme
   parsovat; limit = kolik recenzí stáhnout).
3. Vlož výslednou URL do `FIRMY_PROFILE_URL` v `apps/web/wrangler.jsonc` (nebo v Pages
   dashboardu).

Do té doby žádnou akci nedělej — sekce prostě ukáže jen Google (nebo zůstane skrytá).

---

## 3) Lokální vývoj

Pro test na `localhost` vytvoř soubor `apps/web/.dev.vars` (je v `.gitignore`
Wranglerem, nekomituje se):

```
GOOGLE_PLACE_ID=ChIJ...
GOOGLE_API_KEY=...
FIRMY_PROFILE_URL=https://www.firmy.cz/detail/....html?widget&limit=150
```

a spusť `npm run dev:pages` (běh přes Wrangler, který `.dev.vars` načte). Recenze pak
uvidíš i lokálně.

Rychlý test bez UI: otevři `http://localhost:3000/api/reviews` — vrátí JSON. Pole
`sources.google.error` / `sources.firmy.error` ti řekne, proč se zdroj případně
nenačetl (např. `GOOGLE_PLACE_ID / GOOGLE_API_KEY not set`).

---

## 4) Až budou recenze naživo — doporučení

- **Ověřený Google profil + recenze je pro lokální SEO nejsilnější páka.** Po nasazení
  pošli hostům odkaz na hodnocení.
- Do strukturovaných dat (`LodgingBusiness` JSON-LD v `apps/web/src/lib/business.ts`)
  lze doplnit `aggregateRating`, až budou recenze reálná a ustálená. **Záměrně to tam
  zatím není** — schema.org zakazuje uvádět vymyšlené nebo prázdné hodnocení a Google
  za to penalizuje. Dej vědět, až budou data, a doplním to z ověřeného průměru.
- V `sameAs` (tamtéž) už jsou odkazy na Google Maps, Booking.com a mastale.cz.
