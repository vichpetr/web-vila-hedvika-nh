import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import {
  bookingSchema,
  calculatePrice,
  parsePercentSetting,
  DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT,
  getClientEmailHtml,
  toDateOnly,
  daysBetween,
  getPaymentDeadline,
  parseDaysSetting,
  DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL,
} from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

/** Two checkout-exclusive ranges overlap iff aStart < bEnd && bStart < aEnd. */
function rangesOverlap(aStart: string, aEnd: string, bStart: string, bEnd: string): boolean {
  return aStart < bEnd && bStart < aEnd;
}

/**
 * Edit a reservation BEFORE payment. Only reservations in the 'reserved' state can be
 * edited — once paid, the amount, variable symbol and QR are locked in for the bank
 * reconciliation, so changing them would break payment pairing.
 *
 * Recomputes the price from the current price_per_night, regenerates the QR code (same
 * variable symbol, new amount), keeps the Google Calendar event in sync, re-evaluates
 * the auto-cancel exemption for the new arrival date, and optionally re-sends the
 * confirmation e-mail with the updated payment details.
 */
export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const body = await request.json() as any;
    const { id, notify } = body;

    // Validate guest fields + dates with the same schema the booking form uses.
    const result = bookingSchema.safeParse(body);
    if (!result.success) {
      return Response.json({ message: result.error.errors[0].message }, { status: 400 });
    }
    const { firstName, lastName, email, phone, guests, dateFrom, dateTo } = result.data;

    const runtime = getRuntime();
    const db = runtime.env.DB;
    if (!db) return Response.json({ message: 'Databáze není dostupná.' }, { status: 500 });

    const reservation = await db.prepare("SELECT * FROM reservations WHERE id = ?").bind(id).first() as any;
    if (!reservation) return new Response(null, { status: 404 });

    if (reservation.status !== 'reserved') {
      return Response.json({
        message: 'Upravit lze jen rezervaci před zaplacením (stav „Rezervováno“).',
      }, { status: 400 });
    }

    // Date sanity: date-only, arrival before departure, not in the past.
    const arrival = dateFrom.split('T')[0];
    const departure = dateTo.split('T')[0];
    const today = toDateOnly(new Date());
    if (daysBetween(arrival, departure) <= 0) {
      return Response.json({ message: 'Datum odjezdu musí být po datu příjezdu.' }, { status: 400 });
    }
    if (daysBetween(today, arrival) < 0) {
      return Response.json({ message: 'Termín rezervace nemůže být v minulosti.' }, { status: 400 });
    }

    // Overlap check against other active reservations (source of truth is the DB).
    const { results: others } = await db.prepare(
      "SELECT date_from, date_to FROM reservations WHERE status != 'cancelled' AND id != ?"
    ).bind(id).all() as { results: { date_from: string; date_to: string }[] };
    const collision = (others || []).some(r =>
      rangesOverlap(arrival, departure, r.date_from.split('T')[0], r.date_to.split('T')[0])
    );
    if (collision) {
      return Response.json({ message: 'Zvolený termín se překrývá s jinou rezervací.' }, { status: 409 });
    }

    // Recompute the price from the current per-night rate — never trust a client value.
    const { results: priceSettings } = await db.prepare("SELECT key, value FROM settings WHERE key IN ('price_per_night', 'single_night_surcharge_pct')").all();
    const priceMap = Object.fromEntries((priceSettings || []).map((s: any) => [s.key, s.value]));
    const rawPrice = priceMap['price_per_night'] as string | undefined;
    const pricePerNight = rawPrice ? parseInt(rawPrice) : NaN;
    if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
      return Response.json({ message: 'Cena za noc není nastavena v administraci.' }, { status: 503 });
    }
    const surchargePct = parsePercentSetting(priceMap['single_night_surcharge_pct'], DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT);
    const totalPrice = calculatePrice(dateFrom, dateTo, pricePerNight, surchargePct);
    const variableSymbol = reservation.variable_symbol || '';

    // Payment deadline / auto-cancel exemption for the (possibly new) arrival date.
    const { results: dueRows } = await db.prepare(
      "SELECT value FROM settings WHERE key = 'payment_due_days_before_arrival'"
    ).all();
    const paymentDueDays = parseDaysSetting(dueRows?.[0]?.value as string | undefined, DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL);
    let paymentDueDate = getPaymentDeadline(arrival, paymentDueDays);
    const exemptFromAutoCancel = daysBetween(today, paymentDueDate) <= 0;
    if (exemptFromAutoCancel) paymentDueDate = arrival;

    // Bank account for QR + email.
    const bankAccountSetting = await db.prepare("SELECT value FROM settings WHERE key = 'bank_account'").first() as { value: string } | null;
    const bankAccount = bankAccountSetting?.value || '';

    // Regenerate the QR (same VS, new amount) and overwrite the R2 object.
    if (runtime.env.BUCKET && bankAccount && totalPrice > 0 && variableSymbol) {
      try {
        const { generateQrCodeBuffer } = await import('@vila-hedvika/shared');
        const qrResult = await generateQrCodeBuffer(bankAccount, totalPrice, variableSymbol);
        if (qrResult) {
          await runtime.env.BUCKET.put(`qr-platba-${variableSymbol}.png`, qrResult.buffer, {
            httpMetadata: { contentType: 'image/png' },
          });
        }
      } catch (e) {
        console.error('QR regeneration error:', e);
      }
    }

    // Keep the Google Calendar event in sync (update, or create if it was missing).
    let googleEventId = reservation.google_event_id || '';
    if (runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID) {
      try {
        const calendar = await import('@/lib/calendar');
        const eventPayload = { firstName, lastName, email, phone, guests, dateFrom, dateTo, status: 'reserved' };
        if (googleEventId) {
          await calendar.updateCalendarEvent(runtime.env, googleEventId, eventPayload);
        } else {
          const created = await calendar.createCalendarEvent(runtime.env, eventPayload) as { id: string };
          googleEventId = created?.id || '';
        }
      } catch (e) {
        console.error('Calendar sync error during edit:', e);
      }
    }

    // Persist. Reset the payment-reminder flag so a fresh reminder can go out for the
    // new deadline (the reminder only fires inside its 2-day window anyway).
    await db.prepare(
      `UPDATE reservations
       SET first_name = ?, last_name = ?, email = ?, phone = ?, guests = ?, date_from = ?, date_to = ?,
           price = ?, google_event_id = ?, exempt_from_auto_cancel = ?, payment_reminder_sent = 0
       WHERE id = ?`
    ).bind(
      firstName, lastName, email, phone, guests, dateFrom, dateTo,
      totalPrice, googleEventId, exemptFromAutoCancel ? 1 : 0, id,
    ).run();

    // Optionally re-send the confirmation e-mail with the updated payment details.
    if (notify && runtime.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import('resend');
        const resend = new Resend(runtime.env.RESEND_API_KEY);
        const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

        const { results: allSettings } = await db.prepare(
          "SELECT key, value FROM settings WHERE key IN ('email_template', 'email_template_en', 'contact_phone')"
        ).all();
        const sMap = Object.fromEntries((allSettings || []).map((s: any) => [s.key, s.value]));

        const emailResponse = await getClientEmailHtml({
          firstName, lastName, email, phone, guests, dateFrom, dateTo,
          totalPrice, variableSymbol, baseUrl, bankAccount,
          templateCs: sMap['email_template'] || '',
          templateEn: sMap['email_template_en'] || '',
          paymentDueDate,
          contactPhone: (sMap['contact_phone'] || '').trim() || undefined,
        });

        await resend.emails.send({
          from: 'Vila Hedvika <info@vila-hedvika.net>',
          to: [email],
          subject: `Aktualizace rezervace: Vila Hedvika`,
          html: emailResponse.html,
          attachments: emailResponse.attachments,
        });
      } catch (e) {
        console.error('Edit confirmation email error:', e);
      }
    }

    return Response.json({ success: true, totalPrice });
  } catch (error) {
    console.error('Edit reservation API error:', error);
    return new Response(null, { status: 500 });
  }
}
