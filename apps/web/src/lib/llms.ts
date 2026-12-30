// Agent-readable site summary. Single source of truth: /llms.txt (app/llms.txt/route.ts)
// and the Accept: text/markdown negotiation in middleware.ts both serve this string.
// Keep it truthful — only real facts, real endpoints.

import { NAP } from "./business";

/** Contact phone and check-in/out times are admin-managed (settings contact_phone /
 *  checkin_time / checkout_time); the /llms.txt route passes the live values, middleware
 *  falls back to the defaults below. */
export const buildLlmsMd = (
  contactPhone: string = NAP.phone,
  checkinTime: string = NAP.checkinTime,
  checkoutTime: string = NAP.checkoutTime,
) => `# Vila Hedvika – stylové ubytování v Nových Hradech u Litomyšle

Celý dům k pronájmu v podzámčí „českého Versailles". Citlivě zrekonstruovaný dům z počátku 20. století v srdci Nových Hradů, ideální pro rodinnou dovolenou, setkání s přáteli nebo klidný únik z velkoměsta.

Adresa: Nové Hrady 118, 539 45 Nové Hrady, Pardubický kraj, Česko.
Kapacita: až 6 osob, 1 ložnice (3 lůžka) a 3 lůžka ve společné místnosti s kuchyní a obývákem. Pronajímá se celý objekt pouze pro vás.
Cena: 1 700 Kč za noc za celý objekt. Cena je konečná. Rezervace na jednu noc je možná s příplatkem za režijní náklady (úklid, výměna prádla).
Check-in: od ${checkinTime}. Check-out: do ${checkoutTime}. Zákaz kouření, domácí mazlíčci nejsou povoleni.
Hodnocení hostů: 4,2 z 5 (Google 4,7 / Mapy.cz 2,5).
Kontakt: info@vila-hedvika.net, telefon ${contactPhone}

## Vybavení
- Malebná zahrada a terasa
- Plně vybavená kuchyně, druhá menší kuchyňka
- Zděný gril a udírna, venkovní posezení
- Parkování u objektu
- Lůžkoviny a ručníky, závěrečný úklid v ceně

## Rezervace a dostupnost
- Dostupnost, sezóna a cena (JSON): GET https://www.vila-hedvika.net/api/availability
  → { occupied: [{start,end,status}], season: {start,end}, pricePerNight, minDaysBeforeArrival }
- Rezervace: vyberte termín v kalendáři na https://www.vila-hedvika.net/cs#booking a vyplňte formulář. Rezervaci potvrdíme e-mailem.
- Rezervaci přes web lze vytvořit nejpozději několik dní před příjezdem (pole minDaysBeforeArrival v /api/availability). Pozdější rezervace pouze telefonicky na ${contactPhone}.

## Recenze
- Živé recenze (JSON, Google + Mapy.cz): https://api.vila-hedvika.net/reviews
- Ohodnotit na Googlu: https://search.google.com/local/writereview?placeid=ChIJU7TWIxOVDUcRxoClJg7byT0
- Ohodnotit na Mapy.cz: https://www.firmy.cz/detail/14041187-vila-hedvika-nove-hrady.html

## Okolí a výlety
Skalní město Toulovcovy maštale (pískovcový labyrint), zámek Nové Hrady („České Versailles", na dohled), Litomyšl (UNESCO, ~15 km), Polička, koupání v okolí. Tipy: https://www.vila-hedvika.net/cs/trips
Okruhy v Toulovcových maštalích: https://www.vila-hedvika.net/cs/trips/toulovcovy-mastale
Zámek Nové Hrady (zahrady, labyrint, muzea): https://www.vila-hedvika.net/cs/trips/zamek-nove-hrady
Litomyšl (co vidět): https://www.vila-hedvika.net/cs/trips/litomysl

## Odkazy
- Web: https://www.vila-hedvika.net
- Google Maps: https://maps.app.goo.gl/uuHsmwkLFtiqAjdA7
- Booking.com: https://www.booking.com/hotel/cz/vila-hedvika-nove-hrady.cs.html
- Mikroregion Maštale: https://www.mastale.cz/cs/vila-hedvika
- Facebook: https://www.facebook.com/profile.php?id=61598228758689
- Instagram: https://www.instagram.com/vilahedvika.novehrady/
`;

/** Default rendering with the fallback phone — used where DB access is unavailable (middleware). */
export const LLMS_MD = buildLlmsMd();
