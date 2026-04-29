import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { generateId } from "lucia";

export const runtime = "edge";

export async function POST(request: Request) {
  try {
    const data = await request.json();
    const { firstName, lastName, email, phone, dateFrom, dateTo } = data as any;
    const { user } = await validateRequest();

    // 1. Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(\+420|\+421)?\s?[1-9][0-9]{2}\s?[0-9]{3}\s?[0-9]{3}$/;

    if (!firstName || !lastName || !email || !phone || !dateFrom || !dateTo) {
      return Response.json({ message: 'Všechna pole jsou povinná.' }, { status: 400 });
    }
    if (!emailRegex.test(email)) return Response.json({ message: 'Neplatný email.' }, { status: 400 });
    if (!phoneRegex.test(phone)) return Response.json({ message: 'Neplatný telefon.' }, { status: 400 });

    const runtime = getRuntime();
    const db = runtime.env.DB;
    let totalPrice = 0;
    let variableSymbol = '';
    let googleEventId = '';
    let userId = user?.id || null;

    if (db) {
      // Link to user if not logged in but email matches
      if (!userId) {
        const existing = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first() as any;
        if (existing) userId = existing.id;
      }

      const { results: priceSettings } = await db.prepare("SELECT value FROM settings WHERE key = 'price_per_night'").all();
      const pricePerNight = parseInt(priceSettings?.[0]?.value || '3500');

      const diffNights = Math.ceil(Math.abs(new Date(dateTo).getTime() - new Date(dateFrom).getTime()) / (1000 * 60 * 60 * 24));
      totalPrice = diffNights * pricePerNight;

      const now = new Date();
      variableSymbol = `${now.toISOString().slice(2, 10).replace(/-/g, '')}${Math.floor(1000 + Math.random() * 9000)}`;

      if (runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID) {
        try {
          const { createCalendarEvent } = await import('@/lib/calendar');
          const calendarResult = await createCalendarEvent(runtime.env, { 
            firstName, lastName, email, phone, dateFrom, dateTo, status: 'reserved' 
          }) as { id: string };
          googleEventId = calendarResult.id;
        } catch (e) {
          console.error('Calendar Error:', e);
        }
      }

      await db.prepare(
        'INSERT INTO reservations (user_id, first_name, last_name, email, phone, date_from, date_to, status, price, variable_symbol, google_event_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(userId, firstName, lastName, email, phone, dateFrom, dateTo, 'reserved', totalPrice, variableSymbol, googleEventId, new Date().toISOString()).run();
    }

    // Email
    if (runtime.env.RESEND_API_KEY) {
      try {
        const { Resend } = await import('resend');
        const { getClientEmailHtml, getAdminEmailHtml } = await import('@vila-hedvika/shared');
        const resend = new Resend(runtime.env.RESEND_API_KEY);
        const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

        let bankAccount = '';
        let templateCs = '';
        let templateEn = '';

        if (db) {
          const { results: allSettings } = await db.prepare("SELECT * FROM settings WHERE key IN ('bank_account', 'email_template', 'email_template_en')").all();
          const sMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));
          bankAccount = sMap['bank_account'] || '';
          templateCs = sMap['email_template'] || '';
          templateEn = sMap['email_template_en'] || '';
        }

        const emailData = {
          firstName,
          lastName,
          email,
          phone,
          dateFrom,
          dateTo,
          totalPrice,
          variableSymbol,
          baseUrl,
          bankAccount,
          templateCs,
          templateEn
        };

        // Send to client
        const clientEmail = await getClientEmailHtml(emailData);
        await resend.emails.send({
          from: 'Vila Hedvika <info@vila-hedvika.net>',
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
            await resend.emails.send({
              from: 'Vila Hedvika <info@vila-hedvika.net>',
              to: adminEmails,
              subject: `NOVÁ REZERVACE: ${firstName} ${lastName}`,
              html: adminEmail.html,
              attachments: adminEmail.attachments,
            });
          }
        }
      } catch (e) {
        console.error('Email Error:', e);
      }
    }

    return Response.json({ message: 'OK' });
  } catch (error) {
    console.error('Booking API Error:', error);
    return Response.json({ message: 'Server error' }, { status: 500 });
  }
}
