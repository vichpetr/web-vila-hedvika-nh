import { getRuntime, runInBackground } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { getContactPhone } from "@/lib/settings";
import { isMailerConfigured, sendEmailLogged } from "@vila-hedvika/shared/mailer";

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

    // Email notifications
    if (isMailerConfigured(runtime.env)) {
      await runInBackground(async () => {
        try {
          const { getCancelEmailHtml } = await import('@vila-hedvika/shared');
          const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

          const emailData = {
            firstName: reservation.first_name,
            lastName: reservation.last_name,
            email: reservation.email,
            phone: reservation.phone,
            dateFrom: reservation.date_from,
            dateTo: reservation.date_to,
            totalPrice: reservation.price || 0,
            variableSymbol: reservation.variable_symbol || '',
            baseUrl,
            contactPhone: await getContactPhone()
          };

          const clientEmail = await getCancelEmailHtml(emailData);
          // Send to client
          await sendEmailLogged(runtime.env, db, 'Cancellation confirmation', {
            to: [reservation.email],
            subject: `Potvrzení zrušení rezervace: Vila Hedvika`,
            html: clientEmail.html,
            attachments: clientEmail.attachments,
          });

          // Send to admins
          if (db) {
            const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all() as { results: { email: string }[] };
            const adminEmails = (admins || []).map(a => a.email);

            if (adminEmails.length > 0) {
              const adminEmail = await getCancelEmailHtml(emailData, true);
              await sendEmailLogged(runtime.env, db, 'Cancellation notice', {
                to: adminEmails,
                subject: `ZRUŠENÍ REZERVACE: ${reservation.first_name} ${reservation.last_name}`,
                html: adminEmail.html,
                attachments: adminEmail.attachments,
              });
            }
          }
        } catch (e) {
          console.error('Email error:', e);
        }
      });
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Cancel API Error:', error);
    return new Response(null, { status: 500 });
  }
}
