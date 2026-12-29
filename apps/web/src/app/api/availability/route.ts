import { getRuntime } from "@/lib/cloudflare";
import {
  CONTACT_PHONE,
  DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL,
  DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT,
  parseDaysSetting,
  parsePercentSetting,
  verifyBookingToken,
} from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const runtime = getRuntime();
    const db = runtime.env.DB;
    let settings: any = {};
    let dbReservations: any[] = [];
    const cancelledEventIds = new Set<string>();

    if (db) {
      // 1. Fetch settings
      const { results } = await db.prepare("SELECT * FROM settings WHERE key IN ('season_start', 'season_end', 'price_per_night', 'booking_min_days_before_arrival', 'contact_phone', 'single_night_surcharge_pct', 'checkin_time', 'checkout_time')").all();
      settings = Object.fromEntries(results.map((r: any) => [r.key, r.value]));

      // 2. Fetch reservations from DB (excluding cancelled)
      const { results: resData } = await db.prepare(
        "SELECT date_from, date_to, status FROM reservations WHERE status != 'cancelled'"
      ).all();
      dbReservations = resData || [];

      // Google events of cancelled reservations must not block the calendar even
      // when their deletion in Google Calendar failed and the event is still there.
      const { results: cancelledRows } = await db.prepare(
        "SELECT google_event_id FROM reservations WHERE status = 'cancelled' AND google_event_id IS NOT NULL AND google_event_id != ''"
      ).all();
      for (const row of (cancelledRows || []) as { google_event_id: string }[]) {
        cancelledEventIds.add(row.google_event_id);
      }
    }

    const season = {
      start: settings['season_start'] || '04-01',
      end: settings['season_end'] || '09-30'
    };

    // price_per_night is admin-managed and not seeded, so it can genuinely be missing.
    // Report null rather than inventing a number — a stale default here reached the
    // calendar, the booking form and (via MCP) AI agents.
    const rawPrice = settings['price_per_night'];
    const parsedPrice = rawPrice ? parseInt(rawPrice) : NaN;
    const pricePerNight = Number.isFinite(parsedPrice) ? parsedPrice : null;

    // Short-notice bookings go through the phone; a valid admin-issued link (?rt=)
    // lifts this restriction and the season limits for this visitor.
    let minDaysBeforeArrival = parseDaysSetting(
      settings['booking_min_days_before_arrival'],
      DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL,
    );
    let seasonRestricted = true;
    const bypassToken = new URL(request.url).searchParams.get('rt');
    if (bypassToken && runtime.env.FIO_ENCRYPTION_KEY &&
        await verifyBookingToken(bypassToken, runtime.env.FIO_ENCRYPTION_KEY)) {
      minDaysBeforeArrival = 0;
      seasonRestricted = false;
    }

    // 3. Get Google Calendar dates
    let googleOccupied: any[] = [];
    const hasGoogleCreds =
      runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL &&
      !runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL.includes('project-id') &&
      runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY &&
      !runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY.includes('PRIVATE KEY') === false; // Key should contain the tag

    if (hasGoogleCreds && runtime.env.GOOGLE_CALENDAR_ID && !runtime.env.GOOGLE_CALENDAR_ID.includes('your_calendar_id')) {
      try {
        const { getOccupiedDates } = await import('@/lib/calendar');
        googleOccupied = await getOccupiedDates(runtime.env);
      } catch (e) {
        console.error('Google Calendar Error:', e);
      }
    }

    // DB reservations come first: the database is the source of truth for the status.
    // A Google event may lag behind (e.g. keep its [PENDING] prefix after the payment
    // was paired), and the calendar UI takes the first matching range for a day.
    const finalOccupied = [
      ...dbReservations.map(r => ({ start: r.date_from, end: r.date_to, status: r.status })),
      ...googleOccupied
        .filter((e: any) => !e.id || !cancelledEventIds.has(e.id))
        .map((e: any) => ({ start: e.start, end: e.end, status: e.status }))
    ];

    return Response.json({
      occupied: finalOccupied,
      season,
      seasonRestricted,
      pricePerNight,
      minDaysBeforeArrival,
      singleNightSurchargePct: parsePercentSetting(settings['single_night_surcharge_pct'], DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT),
      contactPhone: (settings['contact_phone'] as string | undefined)?.trim() || CONTACT_PHONE,
      checkinTime: (settings['checkin_time'] as string | undefined)?.trim() || '16:00',
      checkoutTime: (settings['checkout_time'] as string | undefined)?.trim() || '10:00'
    });
  } catch (error) {
    console.error('Critical error in availability API:', error);
    return Response.json({
      occupied: [],
      season: { start: '04-01', end: '09-30' },
      pricePerNight: null,
      minDaysBeforeArrival: DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL,
      error: 'Failed to fetch availability'
    });
  }
}
