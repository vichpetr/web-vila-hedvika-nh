import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
	const user = locals.user;
	if (!user || user.role !== "admin") {
		return new Response(null, { status: 401 });
	}

	const { id, status } = await request.json();

	try {
    const db = env.DB;
    
    // 1. Fetch current reservation details to get google_event_id and data
    const reservation = await db.prepare("SELECT * FROM reservations WHERE id = ?").bind(id).first() as any;
    
    if (!reservation) {
      return new Response(JSON.stringify({ error: "Reservation not found" }), { status: 404 });
    }

    // 2. Sync with Google Calendar if enabled
    if (env?.GOOGLE_SERVICE_ACCOUNT_EMAIL && env?.GOOGLE_SERVICE_ACCOUNT_KEY && env?.GOOGLE_CALENDAR_ID && reservation.google_event_id) {
      try {
        const { updateCalendarEvent, deleteCalendarEvent } = await import('../../../lib/calendar');
        
        if (status === 'cancelled') {
          // Remove from calendar
          await deleteCalendarEvent(env, reservation.google_event_id);
        } else {
          // Update status prefix (reserved -> [PENDING], paid -> no prefix)
          await updateCalendarEvent(env, reservation.google_event_id, {
            firstName: reservation.first_name,
            lastName: reservation.last_name,
            email: reservation.email,
            phone: reservation.phone,
            dateFrom: reservation.date_from,
            dateTo: reservation.date_to,
            status: status
          });
        }
      } catch (calendarError) {
        console.error('Google Calendar Sync Error during update:', calendarError);
        // We continue even if calendar fails, but log it
      }
    }

    // 3. Update DB
		await db.prepare("UPDATE reservations SET status = ? WHERE id = ?")
			.bind(status, id)
			.run();

		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
    console.error('Update reservation API error:', e);
		return new Response(null, { status: 500 });
	}
};