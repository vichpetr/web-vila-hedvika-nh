import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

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

    // Email notification if status is 'paid'
    if (status === 'paid' && runtime.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import('resend');
        const { getPaidEmailHtml } = await import('@vila-hedvika/shared');
        const resend = new Resend(runtime.env.RESEND_API_KEY);
        const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

        const { results: infoRows } = await db.prepare(
          "SELECT key, value FROM settings WHERE key IN ('paid_email_info_cs', 'paid_email_info_en', 'contact_phone')"
        ).all();
        const infoMap = Object.fromEntries((infoRows || []).map((s: any) => [s.key, s.value]));

        const emailData = {
          firstName: reservation.first_name,
          lastName: reservation.last_name,
          email: reservation.email,
          phone: reservation.phone,
          guests: reservation.guests,
          dateFrom: reservation.date_from,
          dateTo: reservation.date_to,
          totalPrice: reservation.price || 0,
          variableSymbol: reservation.variable_symbol || '',
          baseUrl,
          paidInfoCs: infoMap['paid_email_info_cs'] || '',
          paidInfoEn: infoMap['paid_email_info_en'] || '',
          contactPhone: (infoMap['contact_phone'] || '').trim() || undefined
        };

        const emailResponse = await getPaidEmailHtml(emailData);

        // Send to client
        await resend.emails.send({
          from: 'Vila Hedvika <info@vila-hedvika.net>',
          to: [reservation.email],
          subject: `Platba přijata: Vila Hedvika`,
          html: emailResponse.html,
          attachments: emailResponse.attachments,
        });

        // Send to admins
        if (db) {
          const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all() as { results: { email: string }[] };
          const adminEmails = (admins || []).map(a => a.email);

          if (adminEmails.length > 0) {
            await resend.emails.send({
              from: 'Vila Hedvika <info@vila-hedvika.net>',
              to: adminEmails,
              subject: `PLATBA PŘIJATA: ${reservation.first_name} ${reservation.last_name}`,
              html: emailResponse.html,
              attachments: emailResponse.attachments,
            });
          }
        }
      } catch (e) {
        console.error('Email notification error:', e);
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update reservation API error:', error);
    return new Response(null, { status: 500 });
  }
}
