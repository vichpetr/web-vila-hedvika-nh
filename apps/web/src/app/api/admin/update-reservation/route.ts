import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { sendToGuestAndAdmins } from "@vila-hedvika/shared/reservation-email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const { id, status } = await request.json() as any;
    const runtime = getRuntime();
    const db = runtime.env.DB;

    const reservation = await db.prepare("SELECT * FROM reservations WHERE id = ?").bind(id).first() as any;
    if (!reservation) return new Response(null, { status: 404 });

    if (runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID && reservation.google_event_id) {
      try {
        const { updateCalendarEvent, deleteCalendarEvent } = await import('@/lib/calendar');
        if (status === 'cancelled') {
          // Clear the event id only on confirmed deletion — a kept id lets the daily
          // repair pass retry, and the availability API ignores it either way.
          const deleted = await deleteCalendarEvent(runtime.env, reservation.google_event_id);
          if (deleted) {
            await db.prepare("UPDATE reservations SET google_event_id = '' WHERE id = ?").bind(id).run();
          } else {
            console.error(`Calendar event ${reservation.google_event_id} could not be deleted for reservation ${id}`);
          }
        } else {
          await updateCalendarEvent(runtime.env, reservation.google_event_id, {
            firstName: reservation.first_name,
            lastName: reservation.last_name,
            email: reservation.email,
            phone: reservation.phone,
            guests: reservation.guests,
            dateFrom: reservation.date_from,
            dateTo: reservation.date_to,
            status: status
          });
        }
      } catch (e) {
        console.error('Calendar sync error:', e);
      }
    }

    await db.prepare("UPDATE reservations SET status = ? WHERE id = ?").bind(status, id).run();

    if (status === 'paid') {
      await sendToGuestAndAdmins(runtime.env, db, 'paid', reservation);
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update reservation API error:', error);
    return new Response(null, { status: 500 });
  }
}
