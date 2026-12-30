# SEO — co je hotové v kódu a co udělat ručně

Kontext: audit ze Search Console (30. 4. – 29. 7. 2026) ukázal 9 prokliků / 148 zobrazení
za 3 měsíce. Web je technicky v pořádku; problém je viditelnost. Tři příčiny: (1) značka
„Vila Hedvika" se plete se známější vilou v Rožnově, (2) web necílí generické lokální
dotazy, (3) nový web bez off-page signálů (Google/Firmy profil, zpětné odkazy).

Tato větev řeší část v kódu. Zbytek jsou účty a profily mimo repozitář — níže.

---

## Co je hotové v kódu (tato větev)

| Změna | Soubor | Efekt |
|---|---|---|
| `aggregateRating` v JSON-LD (z živých recenzí) | `lib/business.ts`, `lib/settings.ts`, `[lang]/layout.tsx` | Hvězdičky ve výsledcích Google → vyšší CTR |
| `priceRange` v JSON-LD (z `price_per_night`) | `lib/business.ts`, `lib/settings.ts` | Google zná cenovou hladinu |
| Firmy.cz přidán do `sameAs` | `lib/business.ts` | Spáruje web s profilem na Seznam/Mapy.cz |
| Lokální sekce „Kde Vila Hedvika stojí" | `[lang]/page.tsx`, `i18n/ui.ts` | Cílí „ubytování Litomyšl", „Toulovcovy Maštale", „České Versailles" |
| Titulek a popisek úvodní stránky (`home.metaTitle`, `home.metaDescription`) | `i18n/ui.ts`, `[lang]/layout.tsx` | Cílí „ubytování Litomyšl“ (720 hledání měsíčně) a „vila hedvika nové hrady“ |
| Stránka `/trips/toulovcovy-mastale` | `components/TripArticle.tsx`, `lib/trips.ts`, `i18n/ui.ts` | Cílí „toulovcovy maštale“ (6 600) a „toulovcovy maštale okruhy“ (330) |
| Stránky `/trips/zamek-nove-hrady` a `/trips/litomysl` | `components/TripArticle.tsx`, `lib/trips.ts`, `i18n/ui.ts` | Cílí na hledání zámku Nové Hrady a výletů do Litomyšle |
| Facebook a Instagram v `sameAs` a v patičce | `lib/business.ts`, `components/Footer.tsx` | Vyhledávače i hosté si spojí web s vlastními profily |
| IndexNow klíč | `public/0b8bd4a41b38a1f0144fa42f9d0285ad.txt` | Připraveno pro okamžitou indexaci v Bing/Seznam |
| Místo pro Bing ověření | `app/layout.tsx` (komentář) | Kam vložit `msvalidate.01`, pokud nepůjde import z GSC |

`aggregateRating` a `priceRange` se do schématu vloží **jen když jsou reálná data**
(recenze z `api.vila-hedvika.net/reviews`, cena z nastavení). Když chybí, schéma je prostě
neuvede — nikdy se nevymýšlí.

---

## Co musíš udělat ručně

### 1. Google Business Profile — NEJVYŠŠÍ PRIORITA
U ubytování na vesnici rozhoduje mapa a recenze, ne „modré odkazy".
- Nárokovat/dotáhnout profil na <https://business.google.com>.
- Název **přesně** „Vila Hedvika", adresa **Nové Hrady 118, 539 45** — musí se znak po znaku
  shodovat s webem (JSON-LD i patička už to tak mají).
- Kategorie: „Prázdninový dům" / „Ubytování". Přidat fotky, kontakt, web.
- **Aktivně sbírat recenze** — odkaz pro hosty: viz bod 8.

### 2. Firmy.cz / Mapy.cz
Profil už existuje: <https://www.firmy.cz/detail/14041187-vila-hedvika-nove-hrady.html>
(nově je propojený přes `sameAs`).
- Doplnit fotky, kategorii, popis s frází „Nové Hrady u Litomyšle".
- Sbírat i tady recenze — u Seznamu mají velkou váhu.

### 3. Bing Webmaster Tools
Bing pohání i ChatGPT Search, DuckDuckGo a Ecosia.
- Založit účet: <https://www.bing.com/webmasters>.
- Nejjednodušší je **„Import from Google Search Console"** — bez zásahu do kódu.
  (Alternativa: ověření meta tagem — odkomentuj `msvalidate.01` v `app/layout.tsx`.)
- Odeslat sitemapu: `https://www.vila-hedvika.net/sitemap.xml`.

### 4. IndexNow (okamžitá indexace v Bing + Seznam)
Klíč je po nasazení dostupný na
`https://www.vila-hedvika.net/0b8bd4a41b38a1f0144fa42f9d0285ad.txt`.
- V **Bing Webmaster Tools → IndexNow** vlož stejný klíč: `0b8bd4a41b38a1f0144fa42f9d0285ad`.
- Od té chvíle stačí po změně obsahu poslat jeden GET (lze i z prohlížeče):
  ```
  https://api.indexnow.org/indexnow?url=https://www.vila-hedvika.net/cs&key=0b8bd4a41b38a1f0144fa42f9d0285ad
  ```

### 5. Seznam Webmaster (už ověřeno)
- Přihlásit se: <https://search.seznam.cz/wmt> (ověření meta tagem už v kódu je).
- Odeslat sitemapu a nechat zaindexovat `/cs`, `/en`, `/cs/rules`.

### 6. 301 přesměrování non-www → www (Cloudflare)
Dnes žijí obě varianty (`vila-hedvika.net` i `www.vila-hedvika.net`) a dělí si signály.
Canonical to řeší měkce; 301 je čistší.
- Cloudflare dashboard → doména `vila-hedvika.net` → **Rules → Redirect Rules → Create**.
- Když **Hostname equals** `vila-hedvika.net` → **Static redirect** na
  `https://www.vila-hedvika.net` + „Preserve query string" a **301**.
  (Dynamicky: `concat("https://www.vila-hedvika.net", http.request.uri.path)`.)

### 7. Google Search Console
- Ověřit, že je odeslaná sitemapa (`/sitemap.xml`).
- **URL Inspection → Request indexing** pro `/cs`, `/en`, `/cs/rules`.
- Sledovat pozici fráze **„vila hedvika nové hrady"** a **„ubytování Litomyšl"**.
- Po nasazení projet **Rich Results Test** (<https://search.google.com/test/rich-results>)
  na `https://www.vila-hedvika.net/cs` — musí najít `LodgingBusiness` s `aggregateRating`.

### 8. Recenze — dlouhodobě nejdůležitější
- Google odkaz „napsat recenzi" (funguje bez API klíče):
  `https://search.google.com/local/writereview?placeid=<GOOGLE_PLACE_ID>`
  (Place ID je v nastavení cron workeru `GOOGLE_PLACE_ID`.)
- Poslat hostům po pobytu (poděkovací e-mail už web odesílá — lze do něj přidat výzvu
  k hodnocení; udělám na požádání).

### 9. Zpětné odkazy (postupně)
Cíl: ubytovací a turistické portály regionu.
- <https://www.kudyznudy.cz/aktivity/vila-hedvika-pohodovy-pobyt-v-srdci-novych-hradu> (zápis už existuje — odkaz
  má vést na úvodní stránku webu, e-mail na info@vila-hedvika.net)
- Turistický web Litomyšlska / města Litomyšl
- <https://www.mastale.cz> (Toulovcovy Maštale — už na vás odkazuje, udržet)
- Regionální ubytovací katalogy (e-chalupy, Českého dědictví UNESCO apod.)

---

## Priorita

- **Hned:** 1 (GBP), 3 + 4 (Bing + IndexNow), 7 (GSC request indexing).
- **Do měsíce:** 2 (Firmy.cz), 6 (301), 9 (první odkazy).
- **Průběžně:** 8 (recenze), sledování pozic.
