/**
 * Single source of truth for the business's public facts (NAP) and its schema.org
 * JSON-LD. Every value here must be verifiable — never guess an address, ID or rating.
 *
 * NAP must match the Google Business Profile and Booking.com listing character for
 * character; mismatches are what stop Google pairing the site with the map listing.
 */

export const BOOKING_COM_URL = "https://www.booking.com/hotel/cz/vila-hedvika-nove-hrady.cs.html";

export const NAP = {
  name: "Vila Hedvika",
  email: "info@vila-hedvika.net",

  /** Owner's phone — short-notice bookings are arranged on this number. */
  phone: "+420 733 571 927",

  /** A village: no street name, the číslo popisné alone is the whole address line. */
  streetAddress: "Nové Hrady 118",
  postalCode: "539 45",

  addressLocality: "Nové Hrady",
  addressRegion: "Pardubický kraj",
  addressCountry: "CZ",

  /** From the owner's Google Maps listing (place coordinates, not the map centre). */
  latitude: 49.8522684,
  longitude: 16.1425226,
  googleMapsUrl: "https://maps.app.goo.gl/uuHsmwkLFtiqAjdA7",

  /** Own social profiles: linked from the footer and part of sameAs. */
  socialProfiles: [
    { name: "Facebook", url: "https://www.facebook.com/profile.php?id=61598228758689" },
    { name: "Instagram", url: "https://www.instagram.com/vilahedvika.novehrady/" },
  ],

  /** Owner-confirmed listings of THIS property. sameAs tells Google they are the
      same entity — verified to be the Nové Hrady villa, not a same-named one. */
  externalProfiles: [
    BOOKING_COM_URL,
    "https://www.mastale.cz/cs/vila-hedvika",
    "https://www.firmy.cz/detail/14041187-vila-hedvika-nove-hrady.html",
  ],

  /** Whole-property rental: 1 bedroom (3 beds) + 3 beds in the shared living room. */
  numberOfBedrooms: 1,
  maxOccupancy: 6,

  checkinTime: "16:00",
  checkoutTime: "10:00",
  petsAllowed: false,
  smokingAllowed: false,
} as const;

/** The visible NAP. Must stay identical to the JSON-LD address and the Google profile. */
export const FORMATTED_ADDRESS = `${NAP.streetAddress}, ${NAP.postalCode} ${NAP.addressLocality}`;

/** Only amenities stated on the site itself, per locale (schema.org name is language-specific). */
const AMENITIES: Record<string, string[]> = {
  cs: [
    "Zahrada",
    "Terasa",
    "Plně vybavená kuchyně",
    "Zděný gril a udírna",
    "Parkování u objektu",
    "Lůžkoviny a ručníky",
    "Závěrečný úklid v ceně",
  ],
  en: [
    "Garden",
    "Terrace",
    "Fully equipped kitchen",
    "Brick grill and smokehouse",
    "Parking at the property",
    "Bed linen and towels",
    "Final cleaning included",
  ],
};

/** Escapes `<` so a value can never break out of the surrounding </script> tag. */
export function serializeJsonLd(schema: object): string {
  return JSON.stringify(schema).replace(/</g, "\\u003c");
}

export function buildLodgingSchema(opts: {
  siteUrl: string;
  lang: string;
  name: string;
  description: string;
  imageUrl: string;
  /** Admin-managed contact phone; defaults to the NAP constant. */
  phone?: string;
  /** Admin-managed check-in / check-out times (HH:MM); default to the NAP constants. */
  checkinTime?: string;
  checkoutTime?: string;
  /** Aggregate review score shown on the homepage. Omit when unavailable — never
      fabricate a rating: a made-up score is a Google structured-data violation. */
  aggregateRating?: { ratingValue: number; reviewCount: number } | null;
  /** Nightly price hint (e.g. "1700 Kč"). Omit when the price setting is missing. */
  priceRange?: string | null;
  /** Raw nightly price for a structured Offer. Omit when the price is missing. */
  nightlyPrice?: number | null;
}) {
  const { siteUrl, lang, name, description, imageUrl, phone, checkinTime, checkoutTime, aggregateRating, priceRange, nightlyPrice } = opts;

  const address: Record<string, string> = {
    "@type": "PostalAddress",
    addressLocality: NAP.addressLocality,
    addressRegion: NAP.addressRegion,
    addressCountry: NAP.addressCountry,
  };
  if (NAP.streetAddress) address.streetAddress = NAP.streetAddress;
  if (NAP.postalCode) address.postalCode = NAP.postalCode;

  const schema: Record<string, unknown> = {
    "@context": "https://schema.org",
    "@type": "LodgingBusiness",
    "@id": `${siteUrl}/#lodging`,
    name,
    description,
    url: `${siteUrl}/${lang}`,
    image: `${siteUrl}${imageUrl}`,
    email: NAP.email,
    telephone: phone || NAP.phone,
    address,
    geo: {
      "@type": "GeoCoordinates",
      latitude: NAP.latitude,
      longitude: NAP.longitude,
    },
    hasMap: NAP.googleMapsUrl,
    sameAs: [NAP.googleMapsUrl, ...NAP.externalProfiles, ...NAP.socialProfiles.map((p) => p.url)],
    numberOfRooms: NAP.numberOfBedrooms,
    petsAllowed: NAP.petsAllowed,
    smokingAllowed: NAP.smokingAllowed,
    checkinTime: checkinTime || NAP.checkinTime,
    checkoutTime: checkoutTime || NAP.checkoutTime,
    currenciesAccepted: "CZK",
    containsPlace: {
      "@type": "Accommodation",
      numberOfBedrooms: NAP.numberOfBedrooms,
      occupancy: {
        "@type": "QuantitativeValue",
        maxValue: NAP.maxOccupancy,
        unitText: "osob",
      },
    },
    amenityFeature: (AMENITIES[lang] ?? AMENITIES.cs).map((a) => ({
      "@type": "LocationFeatureSpecification",
      name: a,
      value: true,
    })),
  };

  // Star rating in search results — only when we actually have reviews to back it.
  if (aggregateRating && aggregateRating.reviewCount > 0) {
    schema.aggregateRating = {
      "@type": "AggregateRating",
      ratingValue: aggregateRating.ratingValue,
      reviewCount: aggregateRating.reviewCount,
      bestRating: 5,
      worstRating: 1,
    };
  }

  // Price hint (LodgingBusiness.priceRange is a free-text field).
  if (priceRange) schema.priceRange = priceRange;

  // Structured per-night price. UnitPriceSpecification with unitCode DAY expresses
  // "price per night" precisely; only emit it when we have a real number.
  if (nightlyPrice && nightlyPrice > 0) {
    schema.makesOffer = {
      "@type": "Offer",
      availability: "https://schema.org/InStock",
      url: `${siteUrl}/${lang}#booking`,
      priceSpecification: {
        "@type": "UnitPriceSpecification",
        price: nightlyPrice,
        priceCurrency: "CZK",
        unitCode: "DAY",
      },
    };
  }

  return schema;
}
