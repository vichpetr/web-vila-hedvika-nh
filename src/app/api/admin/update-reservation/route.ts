import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

export const runtime = "edge";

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
          await deleteCalendarEvent(runtime.env, reservation.google_event_id);
        } else {
          await updateCalendarEvent(runtime.env, reservation.google_event_id, {
            firstName: reservation.first_name,
            lastName: reservation.last_name,
            email: reservation.email,
            phone: reservation.phone,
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

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update reservation API error:', error);
    return new Response(null, { status: 500 });
  }
}
