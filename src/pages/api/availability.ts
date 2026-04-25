import type { APIRoute } from 'astro';

export const GET: APIRoute = async ({ locals }) => {
  try {
    // @ts-ignore
    const env = locals.runtime?.env;

    if (!env || !env.GOOGLE_SERVICE_ACCOUNT_EMAIL || !env.GOOGLE_SERVICE_ACCOUNT_KEY) {
      // Mock data for development
      return new Response(JSON.stringify({
        occupied: [
          { start: '2026-05-01', end: '2026-05-05' },
          { start: '2026-05-15', end: '2026-05-20' }
        ],
        season: { start: '04-01', end: '09-30' }
      }), { status: 200 });
    }

    // Dynamic import to avoid loading googleapis during initial SSR bundle build
    const { getOccupiedDates } = await import('../../lib/calendar');
    const occupiedDates = await getOccupiedDates(env);

    return new Response(JSON.stringify({
      occupied: occupiedDates,
      season: {
        start: env.SEASON_START || '04-01',
        end: env.SEASON_END || '09-30'
      }
    }), { status: 200 });
  } catch (error) {
    console.error('Critical error in availability API:', error);
    return new Response(JSON.stringify({
      occupied: [],
      season: { start: '04-01', end: '09-30' },
      error: 'Failed to fetch availability'
    }), { status: 200 });
  }
};
