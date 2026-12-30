import { getDB } from "./cloudflare";
import { NAP } from "./business";
import { REVIEWS_API_URL } from "./images";

/**
 * Admin-managed contact phone (settings key `contact_phone`). Falls back to the
 * NAP constant so the site keeps a phone number even before the setting exists.
 */
export async function getContactPhone(): Promise<string> {
  const db = getDB();
  if (db) {
    try {
      const row = await db.prepare("SELECT value FROM settings WHERE key = 'contact_phone'").first() as { value: string } | null;
      const value = row?.value?.trim();
      if (value) return value;
    } catch (e) {
      console.error("Failed to read contact_phone setting:", e);
    }
  }
  return NAP.phone;
}

/**
 * Admin-managed check-in / check-out times (settings keys `checkin_time` / `checkout_time`).
 * Single source of truth for every time reference (calendar, rules, JSON-LD, llms.txt),
 * so the admin sets it once. Falls back to sensible defaults before the settings exist.
 */
export async function getCheckTimes(): Promise<{ checkin: string; checkout: string }> {
  const result = { checkin: "16:00", checkout: "10:00" };
  const db = getDB();
  if (db) {
    try {
      const { results } = await db.prepare(
        "SELECT key, value FROM settings WHERE key IN ('checkin_time', 'checkout_time')",
      ).all();
      const map = Object.fromEntries((results || []).map((r: any) => [r.key, r.value]));
      if (map['checkin_time']?.trim()) result.checkin = map['checkin_time'].trim();
      if (map['checkout_time']?.trim()) result.checkout = map['checkout_time'].trim();
    } catch (e) {
      console.error("Failed to read check-in/out settings:", e);
    }
  }
  return result;
}

/**
 * Admin-managed nightly price for the structured data: both the `priceRange` text
 * hint (e.g. "1700 Kč") and the raw number for a proper `Offer`. Returns null when
 * the price is not configured — a missing price must never become a fabricated one.
 */
export async function getPricing(): Promise<{ priceRange: string; nightlyPrice: number } | null> {
  const db = getDB();
  if (db) {
    try {
      const row = await db.prepare("SELECT value FROM settings WHERE key = 'price_per_night'").first() as { value: string } | null;
      const value = row?.value?.trim();
      const nightlyPrice = value ? parseInt(value, 10) : NaN;
      if (Number.isFinite(nightlyPrice) && nightlyPrice > 0) {
        return { priceRange: `${nightlyPrice} Kč`, nightlyPrice };
      }
    } catch (e) {
      console.error("Failed to read price_per_night setting:", e);
    }
  }
  return null;
}

export type BookingComRating = { rating: number; count: number };

/**
 * Booking.com score typed in by the admin (`booking_com_rating` on Booking's 1–10 scale,
 * `booking_com_count`). Booking forbids automated reading of its pages and public use of
 * its review API, so this must not be replaced by a fetch. Null hides the score.
 */
export async function getBookingComRating(): Promise<BookingComRating | null> {
  const db = getDB();
  if (!db) return null;
  try {
    const { results } = await db.prepare(
      "SELECT key, value FROM settings WHERE key IN ('booking_com_rating', 'booking_com_count')",
    ).all();
    const map = Object.fromEntries((results || []).map((r: any) => [r.key, r.value]));
    const rating = Number(String(map['booking_com_rating'] ?? '').replace(',', '.'));
    const count = Number(map['booking_com_count']);
    if (rating >= 1 && rating <= 10 && Number.isInteger(count) && count > 0) return { rating, count };
  } catch (e) {
    console.error("Failed to read Booking.com rating settings:", e);
  }
  return null;
}

/**
 * Aggregate review score for JSON-LD, fetched from the same public reviews endpoint
 * the homepage renders — so the star rating in structured data always matches what
 * a visitor sees. Best-effort: any failure (endpoint down, no reviews configured)
 * returns null and the schema simply omits the rating rather than inventing one.
 */
type AggregateRating = { ratingValue: number; reviewCount: number };

// The endpoint is edge-cached for an hour; mirror that per isolate so we don't refetch
// on every render (force-dynamic routes bypass the Next.js fetch cache).
const RATING_TTL_MS = 3600 * 1000;
let cachedRating: { value: AggregateRating; expiresAt: number } | null = null;

export async function getAggregateRating(): Promise<AggregateRating | null> {
  if (!REVIEWS_API_URL) return null;
  if (cachedRating && cachedRating.expiresAt > Date.now()) return cachedRating.value;
  try {
    const res = await fetch(REVIEWS_API_URL);
    if (!res.ok) return null;
    const data = (await res.json()) as { rating?: number; count?: number };
    if (typeof data.rating === "number" && typeof data.count === "number" && data.count > 0) {
      const value = { ratingValue: data.rating, reviewCount: data.count };
      cachedRating = { value, expiresAt: Date.now() + RATING_TTL_MS };
      return value;
    }
  } catch (e) {
    console.error("Failed to fetch aggregate rating:", e);
  }
  return null;
}
