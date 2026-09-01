// Cached layer in front of buildReviewsData.
//
// Why this exists: the Google Place Details call that backs /reviews asks for
// `rating`, `user_ratings_total` and `reviews` — all Atmosphere fields, Google's most
// expensive SKU (~$40 / 1000 calls, only ~1000 calls free per month). The reviews are
// fetched by the browser on every homepage visit, so without a cache the bill scales
// with traffic. Reviews change a few times a year, so we refresh once a day from cron
// and every request is served from D1 instead of from Google.

import { buildReviewsData, type ReviewsConfig, type ReviewsData } from "./reviews";

/** How long a stored payload is served before the cron refresh is considered broken. */
export const REVIEWS_CACHE_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

interface CacheRow {
  payload: string;
  fetched_at: string;
}

/** Stored payload, or null when nothing has been cached yet / the row is unreadable. */
export async function readReviewsCache(
  db: any,
): Promise<{ data: ReviewsData; fetchedAt: string } | null> {
  if (!db) return null;
  try {
    const row = (await db
      .prepare("SELECT payload, fetched_at FROM reviews_cache WHERE id = 1")
      .first()) as CacheRow | null;
    if (!row?.payload) return null;
    return { data: JSON.parse(row.payload) as ReviewsData, fetchedAt: row.fetched_at };
  } catch {
    // A missing table (migration not applied yet) or malformed JSON must not take the
    // endpoint down — the caller falls back to a live fetch.
    return null;
  }
}

async function writeReviewsCache(db: any, data: ReviewsData): Promise<void> {
  if (!db) return;
  await db
    .prepare(
      "INSERT INTO reviews_cache (id, payload, fetched_at) VALUES (1, ?, ?) " +
        "ON CONFLICT(id) DO UPDATE SET payload = excluded.payload, fetched_at = excluded.fetched_at",
    )
    .bind(JSON.stringify(data), new Date().toISOString())
    .run();
}

/**
 * One upstream fetch, plus the decision whether it is worth storing. A run where Google
 * failed must not overwrite a good payload with a blank one, so in that case we keep
 * what is already cached.
 */
async function resolveFresh(
  config: ReviewsConfig,
  cached: { data: ReviewsData; fetchedAt: string } | null,
): Promise<{ data: ReviewsData; store: boolean }> {
  const data = await buildReviewsData(config);
  if (data.sources.google.error && cached && !cached.data.sources.google.error) {
    return { data: cached.data, store: false };
  }
  return { data, store: true };
}

/**
 * Fetch reviews from the upstream sources and store them. Called from the daily cron —
 * this is the only place that is expected to spend a Google Places call. Write errors
 * propagate so the caller can put them in the audit log.
 */
export async function refreshReviewsCache(db: any, config: ReviewsConfig): Promise<ReviewsData> {
  const cached = await readReviewsCache(db);
  const { data, store } = await resolveFresh(config, cached);
  if (store) await writeReviewsCache(db, data);
  return data;
}

/**
 * Reviews for a request: the stored payload if there is one, otherwise a live fetch
 * that seeds the cache. Stale data is served as-is — outdated reviews are better than
 * a spend that grows with traffic — but a payload older than
 * REVIEWS_CACHE_MAX_AGE_MS means the cron stopped running, so we refresh inline.
 */
export async function getCachedReviewsData(db: any, config: ReviewsConfig): Promise<ReviewsData> {
  const cached = await readReviewsCache(db);
  if (cached) {
    const age = Date.now() - new Date(cached.fetchedAt).getTime();
    if (Number.isFinite(age) && age < REVIEWS_CACHE_MAX_AGE_MS) return cached.data;
  }

  const { data, store } = await resolveFresh(config, cached);
  if (store) {
    try {
      await writeReviewsCache(db, data);
    } catch {
      // Cache unavailable (e.g. the migration hasn't been applied yet). The response is
      // still correct — only the saving is lost, so don't fail the request over it.
    }
  }
  return data;
}
