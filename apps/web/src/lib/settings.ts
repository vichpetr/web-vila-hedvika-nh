import { getDB } from "./cloudflare";
import { NAP } from "./business";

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
