import { getDB } from "@/lib/cloudflare";
import { getCheckTimes } from "@/lib/settings";
import { parseDaysSetting, DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL } from "@vila-hedvika/shared";

/** Data shared by the overview and the reservations list. */
export async function loadReservations() {
  const db = getDB();
  const { results: reservations } = db
    ? await db.prepare("SELECT * FROM reservations ORDER BY date_from ASC").all()
    : { results: [] };

  // Needed to show, per unpaid reservation, when its reminder / auto-cancel falls due.
  // The deadline is arrival − this many days; keep the tooltip in sync with the cron.
  const { results: settings } = db
    ? await db.prepare("SELECT key, value FROM settings WHERE key IN ('payment_due_days_before_arrival', 'season_start', 'season_end')").all()
    : { results: [] };
  const map = Object.fromEntries((settings as any[]).map((s) => [s.key, s.value]));

  return {
    reservations: reservations as any[],
    paymentDueDays: parseDaysSetting(map.payment_due_days_before_arrival, DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL),
    season: { start: map.season_start || "04-01", end: map.season_end || "09-30" },
    checkTimes: await getCheckTimes(),
    // The house runs on Czech time whatever the server's or the admin's timezone is.
    today: new Date().toLocaleDateString("en-CA", { timeZone: "Europe/Prague" }),
  };
}
