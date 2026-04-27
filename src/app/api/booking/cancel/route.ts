import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

export const runtime = "edge";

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
        await deleteCalendarEvent(runtime.env, reservation.google_event_id);
      } catch (e) {
        console.error('Calendar error during cancel:', e);
      }
    }

    await db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").bind(id).run();

    // Admin notifications
    if (runtime.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import('resend');
        const resend = new Resend(runtime.env.RESEND_API_KEY);
        const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all();
        const adminEmails = (admins || []).map((a: any) => a.email);

        if (adminEmails.length > 0) {
          const startDate = new Date(reservation.date_from).toLocaleDateString('cs-CZ');
          const endDate = new Date(reservation.date_to).toLocaleDateString('cs-CZ');
          await resend.emails.send({
            from: 'Vila Hedvika <info@vila-hedvika.cz>',
            to: adminEmails,
            subject: `ZRUŠENÍ REZERVACE: ${reservation.first_name} ${reservation.last_name}`,
            html: `<h1>Rezervace byla zrušena</h1><p>Host <strong>${reservation.first_name} ${reservation.last_name}</strong> zrušil svou rezervaci.</p><ul><li><strong>Termín:</strong> ${startDate} - ${endDate}</li></ul>`,
          });
        }
      } catch (e) {
        console.error('Resend error:', e);
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Cancel API Error:', error);
    return new Response(null, { status: 500 });
  }
}
