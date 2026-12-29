import { getRuntime, runInBackground } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import {
  bookingSchema,
  calculatePrice,
  parsePercentSetting,
  DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT,
  generateVariableSymbol,
  getClientEmailHtml,
  getAdminEmailHtml,
  verifyBookingToken,
  toDateOnly,
  daysBetween,
  getPaymentDeadline,
  parseDaysSetting,
  DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL,
  DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL,
  CONTACT_PHONE
} from "@vila-hedvika/shared";
import { isMailerConfigured, sendEmailLogged } from "@vila-hedvika/shared/mailer";

export const dynamic = "force-dynamic";

const TURNSTILE_VERIFY_ENDPOINT = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';

/** Verifies the Cloudflare Turnstile token server-side. Returns false on any failure. */
async function verifyTurnstileToken(secret: string, token: string, ip?: string): Promise<boolean> {
  const body = new URLSearchParams({ secret, response: token });
  if (ip) body.append('remoteip', ip);
  try {
    const response = await fetch(TURNSTILE_VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    const data = (await response.json()) as { success?: boolean };
    return data.success === true;
  } catch (error) {
    console.error('Turnstile verification failed:', error);
    return false;
  }
}

export async function POST(request: Request) {
  try {
    const data = await request.json();
    
    // 1. Validation with Zod
    const result = bookingSchema.safeParse(data);
    if (!result.success) {
      return Response.json({ 
        message: result.error.errors[0].message,
        errors: result.error.errors 
      }, { status: 400 });
    }

    const { firstName, lastName, email, phone, guests, dateFrom, dateTo, bookingToken, turnstileToken } = result.data;
    const { user } = await validateRequest();

    const runtime = getRuntime();
    const db = runtime.env.DB;
    let totalPrice = 0;
    let variableSymbol = '';
    let googleEventId = '';
    let userId = user?.id || null;
    let qrCodeUrl = '';
    let bankAccount = '';
    const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

    // Date sanity: date-only strings, arrival before departure and not in the past.
    const arrival = dateFrom.split('T')[0];
    const departure = dateTo.split('T')[0];
    const today = toDateOnly(new Date());
    if (daysBetween(arrival, departure) <= 0) {
      return Response.json({ message: 'Datum odjezdu musí být po datu příjezdu.' }, { status: 400 });
    }
    if (daysBetween(today, arrival) < 0) {
      return Response.json({ message: 'Termín rezervace nemůže být v minulosti.' }, { status: 400 });
    }

    const isAdmin = user?.role === 'admin';
    const hasValidToken = !!(bookingToken && runtime.env.FIO_ENCRYPTION_KEY &&
      await verifyBookingToken(bookingToken, runtime.env.FIO_ENCRYPTION_KEY));
    const source = isAdmin ? 'admin' : (hasValidToken ? 'link' : 'web');

    // Cloudflare Turnstile — verified only when the secret is configured, so the form
    // keeps working before setup. Admin-created reservations have no widget to solve.
    const turnstileSecret = runtime.env.TURNSTILE_SECRET_KEY;
    if (turnstileSecret && !isAdmin) {
      const ip = request.headers.get('CF-Connecting-IP') ?? undefined;
      if (!turnstileToken || !(await verifyTurnstileToken(turnstileSecret, turnstileToken, ip))) {
        return Response.json({
          error: 'captcha_failed',
          message: 'Ověření proti robotům selhalo. Obnovte prosím stránku a zkuste to znovu.',
        }, { status: 400 });
      }
    }

    let paymentDueDays = DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL;
    let paymentDueDate = '';
    let exemptFromAutoCancel = false;
    let contactPhone = CONTACT_PHONE;

    if (db) {
      // Web bookings must be made at least N days ahead; later than that the guest
      // has to call. Admins and admin-issued links bypass the cutoff.
      const { results: lifecycleSettings } = await db.prepare(
        "SELECT key, value FROM settings WHERE key IN ('booking_min_days_before_arrival', 'payment_due_days_before_arrival', 'contact_phone')"
      ).all();
      const lifecycleMap = Object.fromEntries((lifecycleSettings || []).map((s: any) => [s.key, s.value]));
      const minDays = parseDaysSetting(lifecycleMap['booking_min_days_before_arrival'], DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL);
      paymentDueDays = parseDaysSetting(lifecycleMap['payment_due_days_before_arrival'], DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL);
      contactPhone = (lifecycleMap['contact_phone'] as string | undefined)?.trim() || CONTACT_PHONE;

      const daysUntilArrival = daysBetween(today, arrival);
      if (!isAdmin && !hasValidToken && daysUntilArrival < minDays) {
        return Response.json({
          error: 'too_late_for_web_booking',
          message: `Rezervaci přes web lze vytvořit nejpozději ${minDays} dní před příjezdem. Zavolejte nám prosím na ${contactPhone} a termín domluvíme telefonicky.`,
        }, { status: 400 });
      }

      // If the payment deadline already passed when the reservation is created
      // (short-notice booking via admin or link), the auto-cancel rules do not apply
      // and the payment is due by arrival instead.
      paymentDueDate = getPaymentDeadline(arrival, paymentDueDays);
      exemptFromAutoCancel = daysBetween(today, paymentDueDate) <= 0;
      if (exemptFromAutoCancel) {
        paymentDueDate = arrival;
      }
    }

    if (db) {
      // Link to user if not logged in but email matches
      if (!userId) {
        const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first() as { id: string } | null;
        if (existing) userId = existing.id;
      }

      const { results: priceSettings } = await db.prepare("SELECT key, value FROM settings WHERE key IN ('price_per_night', 'single_night_surcharge_pct')").all();
      const priceMap = Object.fromEntries((priceSettings || []).map((s: any) => [s.key, s.value]));
      const rawPrice = priceMap['price_per_night'] as string | undefined;
      const pricePerNight = rawPrice ? parseInt(rawPrice) : NaN;
      const surchargePct = parsePercentSetting(priceMap['single_night_surcharge_pct'], DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT);

      // Never invent a price: this figure is written to the reservation and goes out in
      // the confirmation e-mail and the payment QR code. If the setting is missing,
      // refuse the booking instead of charging a made-up amount.
      if (!Number.isFinite(pricePerNight) || pricePerNight <= 0) {
        console.error('Booking refused: price_per_night is not configured');
        return Response.json(
          { error: 'price_unavailable', message: 'Cenu se nepodařilo načíst. Zkuste to prosím znovu nebo nás kontaktujte.' },
          { status: 503 },
        );
      }

      totalPrice = calculatePrice(dateFrom, dateTo, pricePerNight, surchargePct);
      variableSymbol = generateVariableSymbol();

      // Get bank account early for QR generation
      const bankAccountSetting = await db.prepare("SELECT value FROM settings WHERE key = 'bank_account'").first() as { value: string };
      bankAccount = bankAccountSetting?.value || '';

      // Generate and upload QR code to R2 if bucket is available
      if (runtime.env.BUCKET && bankAccount && totalPrice > 0) {
        try {
          const { generateQrCodeBuffer } = await import('@vila-hedvika/shared');
          const qrResult = await generateQrCodeBuffer(bankAccount, totalPrice, variableSymbol);
          if (qrResult) {
            const filename = `qr-platba-${variableSymbol}.png`;
            await runtime.env.BUCKET.put(filename, qrResult.buffer, {
              httpMetadata: { contentType: 'image/png' }
            });
            qrCodeUrl = `${baseUrl}/api/qr/${filename}`;
          }
        } catch (e) {
          console.error('QR Upload Error:', e);
        }
      }

      if (runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID) {
        try {
          const { createCalendarEvent } = await import('@/lib/calendar');
          const calendarResult = await createCalendarEvent(runtime.env, {
            firstName, lastName, email, phone, guests, dateFrom, dateTo, status: 'reserved'
          }) as { id: string };
          googleEventId = calendarResult.id;
        } catch (e) {
          console.error('Calendar Error:', e);
        }
      }

      await db.prepare(
        'INSERT INTO reservations (user_id, first_name, last_name, email, phone, guests, date_from, date_to, status, price, variable_symbol, google_event_id, source, exempt_from_auto_cancel, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(userId, firstName, lastName, email, phone, guests, dateFrom, dateTo, 'reserved', totalPrice, variableSymbol, googleEventId, source, exemptFromAutoCancel ? 1 : 0, new Date().toISOString()).run();
    }

    // Email
    if (isMailerConfigured(runtime.env)) {
      await runInBackground(async () => {
        try {
          let templateCs = '';
          let templateEn = '';

          if (db) {
            const { results: allSettings } = await db.prepare("SELECT * FROM settings WHERE key IN ('email_template', 'email_template_en')").all();
            const sMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));
            templateCs = sMap['email_template'] || '';
            templateEn = sMap['email_template_en'] || '';
          }

          const emailData = {
            firstName,
            lastName,
            email,
            phone,
            guests,
            dateFrom,
            dateTo,
            totalPrice,
            variableSymbol,
            baseUrl,
            bankAccount,
            templateCs,
            templateEn,
            qrCodeUrl,
            paymentDueDate,
            contactPhone
          };

          // Send to client
          const clientEmail = await getClientEmailHtml(emailData);
          await sendEmailLogged(runtime.env, db, 'Booking confirmation', {
            to: [email],
            subject: `Potvrzení přijetí rezervace: Vila Hedvika`,
            html: clientEmail.html,
            attachments: clientEmail.attachments,
          });

          // Send to admins
          if (db) {
            const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all() as { results: { email: string }[] };
            const adminEmails = admins.map(a => a.email);

            if (adminEmails.length > 0) {
              const adminEmail = await getAdminEmailHtml(emailData);
              await sendEmailLogged(runtime.env, db, 'New booking notice', {
                to: adminEmails,
                subject: `NOVÁ REZERVACE: ${firstName} ${lastName}`,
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

    return Response.json({ message: 'OK' });
  } catch (error) {
    console.error('Booking API Error:', error);
    return Response.json({ message: 'Server error' }, { status: 500 });
  }
}
