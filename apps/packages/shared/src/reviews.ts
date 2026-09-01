// Live reviews from Google Places and Seznam Firmy.cz/Mapy.cz, merged into one shape
// with a `source` field ("google" | "firmy"). Same contract as the izodiamant reviews
// worker. Pure/env-agnostic: pass config in, get data out — the cron worker wraps this
// in an HTTP handler (see apps/cron/src/index.ts).

export interface Review {
  id: string;
  source: "google" | "firmy";
  author: string;
  text: string;
  date: string;
  rating: number;
  sourceUrl?: string;
  authorUrl?: string;
  profilePhoto?: string;
  /** The other platform where the same review was found (cross-posted, matched by text). */
  alsoOn?: "google" | "firmy";
}

export interface SourceSummary {
  rating: number | null;
  count: number;
  sourceUrl?: string | null;
  error?: string | null;
}

export interface ReviewsData {
  rating: number | null;
  count: number;
  writeReviewUrl: string | null;
  mapyReviewUrl: string | null;
  reviews: Review[];
  sources: { google: SourceSummary; firmy: SourceSummary };
  lastUpdate: string;
}

export interface ReviewsConfig {
  googlePlaceId?: string;
  googleApiKey?: string;
  firmyProfileUrl?: string;
}

interface SourceResult extends SourceSummary {
  reviews: Review[];
}

const slug = (t: string) =>
  String(t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .trim();

// Firmy.cz uses "D. M. YYYY"
const normalizeFirmyDate = (dateStr: string) => {
  const parts = String(dateStr || "").split(".").map((p) => p.trim());
  if (parts.length === 3) {
    return `${parts[2]}-${parts[1].padStart(2, "0")}-${parts[0].padStart(2, "0")}`;
  }
  return dateStr;
};

async function fetchFirmyHtml(profileUrl: string): Promise<string> {
  // Firmy.cz intermittently drops connections; one retry makes the hourly fetch reliable.
  let lastErr: unknown;
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const res = await fetch(profileUrl, {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
          "Accept-Language": "cs-CZ,cs;q=0.9",
        },
      });
      return await res.text();
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr;
}

async function fetchFirmy(profileUrl?: string): Promise<SourceResult> {
  if (!profileUrl) return { reviews: [], rating: null, count: 0, error: "FIRMY_PROFILE_URL not set" };
  try {
    const html = await fetchFirmyHtml(profileUrl);
    const cleanUrl = profileUrl.replace(/\?.*$/, "");
    const blocks = html.split('<div class="item">').slice(1);
    const reviews: Review[] = [];
    for (const block of blocks) {
      const authorMatch = block.match(/<div class="authorName">\s*<span>([^<]+)<\/span>/);
      if (!authorMatch) continue; // an item without an author isn't a review
      const author = authorMatch[1].trim();
      const dateMatch = block.match(/<span class="date">([^<]+)<\/span>/);
      const date = dateMatch ? normalizeFirmyDate(dateMatch[1].trim()) : "2024-01-01";
      // Rating lives on the reviewRating span as title="NN %" (100 % = 5 stars).
      const ratingMatch = block.match(/class="reviewRating[^"]*"[^>]*title="(\d+)\s*%"/);
      const stars = ratingMatch ? parseInt(ratingMatch[1], 10) / 20 : 5;
      // Free-text reviews have a .text block; structured-only ratings (categories,
      // no comment) don't — keep them anyway, they render as a rating-only card.
      const textMatch = block.match(/<div class="text">([\s\S]*?)<\/div>/);
      const text = textMatch ? textMatch[1].trim().replace(/<[^>]*>?/gm, "") : "";
      reviews.push({
        id: `firmy-${date}-${slug(author)}`,
        source: "firmy",
        author,
        text,
        date,
        rating: stars,
        sourceUrl: cleanUrl,
      });
    }
    // Total rating count comes from the widget's analytics payload (reviewsTotal).
    const totalMatch = html.match(/reviewsTotal:\s*(\d+)/);
    const count = totalMatch ? parseInt(totalMatch[1], 10) : reviews.length;
    // No overall score in the widget — average the per-review ratings.
    const rating = reviews.length
      ? Math.round((reviews.reduce((a, r) => a + r.rating, 0) / reviews.length) * 10) / 10
      : null;
    return { reviews, rating, count, sourceUrl: cleanUrl };
  } catch (e) {
    return { reviews: [], rating: null, count: 0, error: `firmy: ${(e as Error).message}` };
  }
}

async function fetchGoogle(placeId?: string, apiKey?: string): Promise<SourceResult> {
  if (!placeId || !apiKey) {
    return { reviews: [], rating: null, count: 0, error: "GOOGLE_PLACE_ID / GOOGLE_API_KEY not set" };
  }
  try {
    // Place Details returns up to 5 most relevant reviews; ask for Czech translations.
    // Only Atmosphere fields are requested — `url` would add the separate Basic Data
    // SKU for a link we can build from the Place ID ourselves (see sourceUrl below).
    const fields = "rating,user_ratings_total,reviews";
    const url = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
      placeId,
    )}&fields=${fields}&language=cs&reviews_no_translations=false&key=${apiKey}`;
    const res = await fetch(url);
    const data = (await res.json()) as {
      status?: string;
      result?: {
        rating?: number;
        user_ratings_total?: number;
        reviews?: Array<{
          author_name: string;
          text?: string;
          time?: number;
          rating?: number;
          author_url?: string;
          profile_photo_url?: string;
        }>;
      };
    };
    if (data.status !== "OK") {
      return { reviews: [], rating: null, count: 0, error: `google: ${data.status}` };
    }
    const place = data.result || {};
    const sourceUrl = `https://www.google.com/maps/place/?q=place_id:${placeId}`;
    const reviews: Review[] = (place.reviews || []).map((r) => {
      const d = new Date((r.time || 0) * 1000);
      const date = isNaN(d.getTime()) ? "2024-01-01" : d.toISOString().slice(0, 10);
      return {
        id: `google-${date}-${slug(r.author_name)}`,
        source: "google",
        author: r.author_name,
        text: (r.text || "").trim(),
        date,
        rating: Number(r.rating) || 5,
        sourceUrl,
        authorUrl: r.author_url,
        profilePhoto: r.profile_photo_url,
      };
    });
    return {
      reviews,
      rating: typeof place.rating === "number" ? place.rating : null,
      count: typeof place.user_ratings_total === "number" ? place.user_ratings_total : reviews.length,
      sourceUrl,
    };
  } catch (e) {
    return { reviews: [], rating: null, count: 0, error: `google: ${(e as Error).message}` };
  }
}

/** Text reduced to comparable form: lowercase, no diacritics, only alphanumerics. */
const normText = (t: string) =>
  String(t || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "");

// Cross-posted reviews are only matched on non-trivial texts to avoid false positives.
const MIN_DEDUPE_LEN = 40;

/** Same review posted on both platforms? Matched by text (identical, or one a long
 *  prefix of the other in case a platform truncates it). Authors are unreliable —
 *  Google and Firmy order first/last name differently. */
function sameReviewText(a: string, b: string): boolean {
  const na = normText(a);
  const nb = normText(b);
  if (na.length < MIN_DEDUPE_LEN || nb.length < MIN_DEDUPE_LEN) return false;
  if (na === nb) return true;
  const [short, long] = na.length <= nb.length ? [na, nb] : [nb, na];
  return short.length >= 60 && long.startsWith(short);
}

/**
 * Collapse a review that appears on both Google and Mapy.cz into a single card,
 * flagged with `alsoOn`. Keeps the first occurrence (Google is sorted first, so it
 * stays primary and keeps its author photo/link); the aggregate rating and per-source
 * counts are untouched — both platforms genuinely hold the review.
 */
function dedupeCrossPosted(reviews: Review[]): Review[] {
  const kept: Review[] = [];
  for (const r of reviews) {
    const dupe = kept.find((k) => k.source !== r.source && sameReviewText(k.text, r.text));
    if (dupe) {
      dupe.alsoOn = r.source;
      if (r.text.length > dupe.text.length) dupe.text = r.text; // keep the fuller text
      if (!dupe.authorUrl && r.authorUrl) dupe.authorUrl = r.authorUrl;
      if (!dupe.profilePhoto && r.profilePhoto) dupe.profilePhoto = r.profilePhoto;
      continue;
    }
    kept.push(r);
  }
  return kept;
}

export async function buildReviewsData(config: ReviewsConfig): Promise<ReviewsData> {
  const [google, firmy] = await Promise.all([
    fetchGoogle(config.googlePlaceId, config.googleApiKey),
    fetchFirmy(config.firmyProfileUrl),
  ]);

  // Sort by date; on ties keep Google first so it stays the primary card of a cross-post.
  const merged = [...google.reviews, ...firmy.reviews].sort(
    (a, b) => b.date.localeCompare(a.date) || (a.source === "google" ? -1 : b.source === "google" ? 1 : 0),
  );
  const allReviews = dedupeCrossPosted(merged);

  // Weighted aggregate rating across whichever sources reported one.
  const weighted: Array<[number, number]> = [];
  if (google.rating != null && google.count) weighted.push([google.rating, google.count]);
  if (firmy.rating != null && firmy.count) weighted.push([firmy.rating, firmy.count]);
  let aggregate: number | null = null;
  if (weighted.length) {
    const totalN = weighted.reduce((a, [, n]) => a + n, 0);
    aggregate = weighted.reduce((a, [r, n]) => a + r * n, 0) / totalN;
  }

  // Google's direct "write a review" link needs only the Place ID (no API key).
  const writeReviewUrl = config.googlePlaceId
    ? `https://search.google.com/local/writereview?placeid=${encodeURIComponent(config.googlePlaceId)}`
    : null;
  // Mapy.cz rating goes through the Firmy.cz profile — link to it without the widget query.
  const mapyReviewUrl = config.firmyProfileUrl ? config.firmyProfileUrl.replace(/\?.*$/, "") : null;

  return {
    rating: aggregate != null ? Math.round(aggregate * 10) / 10 : null,
    count: (google.count || 0) + (firmy.count || 0),
    writeReviewUrl,
    mapyReviewUrl,
    reviews: allReviews,
    sources: {
      google: { rating: google.rating, count: google.count, sourceUrl: google.sourceUrl || null, error: google.error || null },
      firmy: { rating: firmy.rating, count: firmy.count, sourceUrl: firmy.sourceUrl || null, error: firmy.error || null },
    },
    lastUpdate: new Date().toISOString(),
  };
}
