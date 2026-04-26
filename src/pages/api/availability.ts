import type { APIRoute } from 'astro';
// @ts-ignore
import { env } from 'cloudflare:workers';

export const GET: APIRoute = async () => {
  try {
    const db = env?.DB;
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
      start: settings['season_start'] || env?.SEASON_START || '04-01',
      end: settings['season_end'] || env?.SEASON_END || '09-30'
    };
    
    const pricePerNight = parseInt(settings['price_per_night'] || '3500');

    // 3. Get Google Calendar dates (usually these are 'confirmed' or 'paid' manually synced)
    let googleOccupied: any[] = [];
    if (env?.GOOGLE_SERVICE_ACCOUNT_EMAIL && env?.GOOGLE_SERVICE_ACCOUNT_KEY && env?.GOOGLE_CALENDAR_ID) {
      try {
        const { getOccupiedDates } = await import('../../lib/calendar');
        googleOccupied = await getOccupiedDates(env);
      } catch (e) {
        console.error('Google Calendar Error:', e);
      }
    } else {
      // Mock data for development if no Google credentials
      googleOccupied = [
        { start: '2026-05-01', end: '2026-05-05' }
      ];
    }

    // Merge and categorize. 
    // We'll treat Google dates as 'paid' by default if they overlap with nothing in DB, 
    // but primarily we trust DB statuses.
    const finalOccupied = [
      ...googleOccupied.map(g => ({ ...g, status: 'confirmed' })),
      ...dbReservations.map(r => ({ start: r.date_from, end: r.date_to, status: r.status }))
    ];
    
    return new Response(JSON.stringify({
      occupied: finalOccupied,
      season,
      pricePerNight
    }), { status: 200 });
  } catch (error) {
    console.error('Critical error in availability API:', error);
    return new Response(JSON.stringify({
      occupied: [],
      season: { start: '04-01', end: '09-30' },
      pricePerNight: 3500,
      error: 'Failed to fetch availability'
    }), { status: 200 });
  }
};