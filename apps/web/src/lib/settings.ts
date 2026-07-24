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
