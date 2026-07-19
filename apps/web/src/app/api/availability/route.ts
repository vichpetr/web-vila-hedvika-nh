import { getRuntime } from "@/lib/cloudflare";

export const runtime = "edge";

export async function GET() {
  try {
    const runtime = getRuntime();
    const db = runtime.env.DB;
    let settings: any = {};
    let dbReservations: any[] = [];
    
    if (db) {
      // 1. Fetch settings
      const { results } = await db.prepare("SELECT * FROM settings WHERE key IN ('season_start', 'season_end', 'price_per_night')").all();
      settings = Object.fromEntries(results.map((r: any) => [r.key, r.value]));

      // 2. Fetch reservations from DB (excluding cancelled)
      const { results: resData } = await db.prepare(
        "SELECT date_from, date_to, status FROM reservations WHERE status != 'cancelled'"
      ).all();
      dbReservations = resData || [];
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

    const finalOccupied = [
      ...googleOccupied,
      ...dbReservations.map(r => ({ start: r.date_from, end: r.date_to, status: r.status }))
    ];
    
    return Response.json({
      occupied: finalOccupied,
      season,
      pricePerNight
    });
  } catch (error) {
    console.error('Critical error in availability API:', error);
    return Response.json({
      occupied: [],
      season: { start: '04-01', end: '09-30' },
      pricePerNight: null,
      error: 'Failed to fetch availability'
    });
  }
}
