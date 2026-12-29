import { getRuntime } from "@/lib/cloudflare";
import {
  getPaymentReminderEmailHtml,
  getAutoCancelEmailHtml,
  getPaymentDeadline,
  parseDaysSetting,
  toDateOnly,
  daysBetween,
  addDays,
  logAudit,
  DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL,
  PAYMENT_REMINDER_DAYS_BEFORE_CANCEL,
} from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

/**
 * Daily payment lifecycle for unpaid reservations:
 *  - a reminder e-mail 2 days before the auto-cancel date,
 *  - automatic cancellation once the payment deadline passes,
 *  - keeping the Google Calendar event of paid reservations in sync (removes the
 *    [PENDING] prefix left behind when the payment was paired outside the web app).
 * Reservations flagged exempt_from_auto_cancel (created short-notice via admin or
 * a bypass link) are never touched.
 *
 * Triggered daily by the cron worker; can be run manually with the CRON_SECRET.
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const authHeader = request.headers.get('Authorization');
    const runtime = getRuntime();

    const secret = runtime.env.CRON_SECRET;
    if (secret && authHeader !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret) {
      return new Response('Unauthorized', { status: 401 });
    }

    const db = runtime.env.DB;
    if (!db) return new Response('Database not available', { status: 500 });

    const { results: settingsRows } = await db.prepare(
      "SELECT key, value FROM settings WHERE key IN ('payment_due_days_before_arrival', 'bank_account', 'contact_phone')"
    ).all();
    const settings = Object.fromEntries((settingsRows || []).map((s: any) => [s.key, s.value]));
    const dueDays = parseDaysSetting(settings['payment_due_days_before_arrival'], DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL);
    const bankAccount = settings['bank_account'] || '';
    const contactPhone = (settings['contact_phone'] as string | undefined)?.trim() || undefined;

    const today = toDateOnly(new Date());
    const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

    const hasGoogleCreds = !!(runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID);

    let resend: any = null;
    let adminEmails: string[] = [];
    if (runtime.env.RESEND_API_KEY) {
      const { Resend } = await import('resend');
      resend = new Resend(runtime.env.RESEND_API_KEY);
      const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all() as { results: { email: string }[] };
      adminEmails = (admins || []).map(a => a.email);
    }

    const { results: unpaid } = await db.prepare(
      "SELECT * FROM reservations WHERE status = 'reserved' AND exempt_from_auto_cancel = 0 AND date_from > ?"
    ).bind(today).all() as { results: any[] };

    let remindersSent = 0;
    let cancelled = 0;

    for (const res of unpaid || []) {
      const deadline = getPaymentDeadline(res.date_from, dueDays);
      const emailData = {
        firstName: res.first_name,
        lastName: res.last_name,
        email: res.email,
        phone: res.phone,
        dateFrom: res.date_from,
        dateTo: res.date_to,
        totalPrice: res.price || 0,
        variableSymbol: res.variable_symbol || '',
        baseUrl,
        bankAccount,
        paymentDueDate: deadline,
        contactPhone,
      };

      if (daysBetween(deadline, today) >= 0 && res.payment_reminder_sent) {
        // Deadline passed and the guest was warned -> cancel and free the dates.
        if (hasGoogleCreds && res.google_event_id) {
          try {
            const { deleteCalendarEvent } = await import('@/lib/calendar');
            const deleted = await deleteCalendarEvent(runtime.env, res.google_event_id);
            if (deleted) {
              await db.prepare("UPDATE reservations SET google_event_id = '' WHERE id = ?").bind(res.id).run();
            }
          } catch (e) {
            console.error('Calendar delete error during auto-cancel:', e);
          }
        }

        await db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?").bind(res.id).run();
        cancelled++;
        await logAudit(db, 'system', `Auto-cancelled reservation #${res.id} (unpaid by ${deadline})`, { vs: res.variable_symbol });

        if (resend) {
          try {
            const clientEmail = await getAutoCancelEmailHtml(emailData);
            await resend.emails.send({
              from: 'Vila Hedvika <info@vila-hedvika.net>',
              to: [res.email],
              subject: 'Zrušení rezervace – neuhrazená platba / Reservation cancelled – payment not received: Vila Hedvika',
              html: clientEmail.html,
            });
            if (adminEmails.length > 0) {
              const adminEmail = await getAutoCancelEmailHtml(emailData, true);
              await resend.emails.send({
                from: 'Vila Hedvika <info@vila-hedvika.net>',
                to: adminEmails,
                subject: `AUTOMATICKÉ ZRUŠENÍ REZERVACE: ${res.first_name} ${res.last_name}`,
                html: adminEmail.html,
              });
            }
            await logAudit(db, 'email', `Sent: Auto-cancel notice to ${res.email}`, { reservationId: res.id });
          } catch (e: any) {
            await logAudit(db, 'email', `Failed: Auto-cancel notice to ${res.email}: ${e.message}`, { reservationId: res.id });
          }
        }
      } else if (
        !res.payment_reminder_sent &&
        daysBetween(today, deadline) <= PAYMENT_REMINDER_DAYS_BEFORE_CANCEL
      ) {
        // Reminder window (2 days before the cancel date). Cancellation never happens
        // before the reminder was sent, so a booking created just before its deadline
        // still gets one day's warning after this reminder.
        if (resend) {
          try {
            // If the deadline already passed (booking created right before it), the
            // effective cancel moment is the next daily run — show tomorrow, not a past date.
            const reminderDueDate = daysBetween(deadline, today) >= 0 ? addDays(today, 1) : deadline;
            const reminder = await getPaymentReminderEmailHtml({ ...emailData, paymentDueDate: reminderDueDate });
            await resend.emails.send({
              from: 'Vila Hedvika <info@vila-hedvika.net>',
              to: [res.email],
              subject: 'Připomínka platby / Payment reminder: Vila Hedvika',
              html: reminder.html,
            });
            await db.prepare("UPDATE reservations SET payment_reminder_sent = 1 WHERE id = ?").bind(res.id).run();
            remindersSent++;
            await logAudit(db, 'email', `Sent: Payment reminder to ${res.email} (deadline ${deadline})`, { reservationId: res.id });
          } catch (e: any) {
            await logAudit(db, 'email', `Failed: Payment reminder to ${res.email}: ${e.message}`, { reservationId: res.id });
          }
        }
      }
    }

    // Repair pass: cancelled reservations whose Google event survived a failed
    // deletion still block the public calendar — retry the delete daily and clear
    // the event id once it is confirmed gone.
    let calendarDeleted = 0;
    if (hasGoogleCreds) {
      const { results: staleCancelled } = await db.prepare(
        "SELECT id, google_event_id FROM reservations WHERE status = 'cancelled' AND google_event_id IS NOT NULL AND google_event_id != ''"
      ).all() as { results: { id: number; google_event_id: string }[] };

      for (const res of staleCancelled || []) {
        try {
          const { deleteCalendarEvent } = await import('@/lib/calendar');
          const deleted = await deleteCalendarEvent(runtime.env, res.google_event_id);
          if (deleted) {
            await db.prepare("UPDATE reservations SET google_event_id = '' WHERE id = ?").bind(res.id).run();
            calendarDeleted++;
          }
        } catch (e) {
          console.error(`Calendar cleanup error for cancelled reservation #${res.id}:`, e);
        }
      }
    }

    // Repair pass: paid reservations whose Google event may still carry [PENDING]
    // (payments paired by the cron worker cannot touch the calendar).
    let calendarSynced = 0;
    if (hasGoogleCreds) {
      const { results: paid } = await db.prepare(
        "SELECT * FROM reservations WHERE status = 'paid' AND google_event_id IS NOT NULL AND google_event_id != '' AND date_to >= ?"
      ).bind(today).all() as { results: any[] };

      for (const res of paid || []) {
        try {
          const { updateCalendarEvent } = await import('@/lib/calendar');
          await updateCalendarEvent(runtime.env, res.google_event_id, {
            firstName: res.first_name,
            lastName: res.last_name,
            email: res.email,
            phone: res.phone,
            dateFrom: res.date_from,
            dateTo: res.date_to,
            status: 'paid',
          });
          calendarSynced++;
        } catch (e) {
          console.error(`Calendar sync error for reservation #${res.id}:`, e);
        }
      }
    }

    return Response.json({ today, dueDays, remindersSent, cancelled, calendarSynced, calendarDeleted });
  } catch (error) {
    console.error('Payment lifecycle cron error:', error);
    return new Response('Internal error', { status: 500 });
  }
}
