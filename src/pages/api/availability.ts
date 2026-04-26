import type { APIRoute } from 'astro';
// @ts-ignore
import { env } from 'cloudflare:workers';

export const GET: APIRoute = async () => {
  try {
    const db = env?.DB;
    let settings: any = {};
    
    if (db) {
      const { results } = await db.prepare("SELECT * FROM settings WHERE key IN ('season_start', 'season_end', 'price_per_night')").all();
      settings = Object.fromEntries(results.map((r: any) => [r.key, r.value]));
    }

    const season = {
      start: settings['season_start'] || env?.SEASON_START || '04-01',
      end: settings['season_end'] || env?.SEASON_END || '09-30'
    };
    
    const pricePerNight = parseInt(settings['price_per_night'] || '3500');

    if (!env || !env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !env.GOOGLE_SERVICE_ACCOUNT_KEY) {
      // Mock data for development
      return new Response(JSON.stringify({
        occupied: [
          { start: '2026-05-01', end: '2026-05-05' },
          { start: '2026-05-15', end: '2026-05-20' }
        ],
        season,
        pricePerNight
      }), { status: 200 });
    }

    // Dynamic import to avoid loading googleapis during initial SSR bundle build
    const { getOccupiedDates } = await import('../../lib/calendar');
    const occupiedDates = await getOccupiedDates(env);
    
    return new Response(JSON.stringify({
      occupied: occupiedDates,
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