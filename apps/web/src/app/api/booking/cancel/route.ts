import { getRuntime, runInBackground } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { sendToGuestAndAdmins } from "@vila-hedvika/shared/reservation-email";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user) return new Response(null, { status: 401 });

    const { id } = await request.json() as any;
    const runtime = getRuntime();
    const db = runtime.env.DB;

    const reservation = await db.prepare("SELECT * FROM reservations WHERE id = ?").bind(id).first() as any;
    if (!reservation) return Response.json({ error: "Not found" }, { status: 404 });

    if (reservation.user_id !== user.id && reservation.email !== user.email && user.role !== 'admin') {
      return Response.json({ error: "Unauthorized" }, { status: 403 });
    }

    if (runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID && reservation.google_event_id) {
      try {
        const { deleteCalendarEvent } = await import('@/lib/calendar');
        const deleted = await deleteCalendarEvent(runtime.env, reservation.google_event_id);
        if (deleted) {
          await db.prepare("UPDATE reservations SET google_event_id = '' WHERE id = ?").bind(id).run();
        }
      } catch (e) {
        console.error('Calendar error during cancel:', e);
      }
    }

    await db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").bind(id).run();

    await runInBackground(async () => {
      await sendToGuestAndAdmins(runtime.env, db, 'cancel', reservation);
    });

    return Response.json({ success: true });
  } catch (error) {
    console.error('Cancel API Error:', error);
    return new Response(null, { status: 500 });
  }
}
