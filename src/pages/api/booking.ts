import type { APIRoute } from 'astro';
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
  try {
    const data = await request.json();
    const { firstName, lastName, email, phone, dateFrom, dateTo } = data;

    // 1. Basic & Regex Validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const phoneRegex = /^(\+420|\+421)?\s?[1-9][0-9]{2}\s?[0-9]{3}\s?[0-9]{3}$/;

    if (!firstName || !lastName || !email || !phone || !dateFrom || !dateTo) {
      return new Response(JSON.stringify({ message: 'Všechna pole jsou povinná.' }), { status: 400 });
    }

    if (!emailRegex.test(email)) {
      return new Response(JSON.stringify({ message: 'Neplatný formát emailu.' }), { status: 400 });
    }

    if (!phoneRegex.test(phone)) {
      return new Response(JSON.stringify({ message: 'Neplatný formát telefonního čísla (+420/421 xxx xxx xxx).' }), { status: 400 });
    }

    const db = env?.DB;
    let totalPrice = 0;
    let variableSymbol = '';
    let googleEventId = '';
    let userId = locals.user?.id || null;

    if (db) {
      // 2. Link to user if not logged in but email exists
      if (!userId) {
        const existingUser = await db.prepare("SELECT id FROM users WHERE email = ?").bind(email).first() as any;
        if (existingUser) {
          userId = existingUser.id;
        }
      }

      // Fetch price per night
      const { results: priceSettings } = await db.prepare("SELECT value FROM settings WHERE key = 'price_per_night'").all();
      const pricePerNight = parseInt(priceSettings?.[0]?.value || '3500');

      // Calculate price
      const startDate = new Date(dateFrom);
      const endDate = new Date(dateTo);
      const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
      const diffNights = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      totalPrice = diffNights * pricePerNight;

      // Generate Variable Symbol: YYMMDD + 4 random digits
      const now = new Date();
      const datePart = now.toISOString().slice(2, 10).replace(/-/g, '');
      const randomPart = Math.floor(1000 + Math.random() * 9000);
      variableSymbol = `${datePart}${randomPart}`;

      // 3. Google Calendar Integration (Create as Pending)
      if (env?.GOOGLE_SERVICE_ACCOUNT_EMAIL && env?.GOOGLE_SERVICE_ACCOUNT_KEY && env?.GOOGLE_CALENDAR_ID) {
        try {
          const { createCalendarEvent } = await import('../../lib/calendar');
          const calendarResult = await createCalendarEvent(env, { 
            firstName, lastName, email, phone, dateFrom, dateTo, status: 'reserved' 
          });
          googleEventId = calendarResult.id;
        } catch (e) {
          console.error('Google Calendar Sync Error:', e);
        }
      }

      try {
        await db.prepare(
          'INSERT INTO reservations (user_id, first_name, last_name, email, phone, date_from, date_to, status, price, variable_symbol, google_event_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)'
        ).bind(userId, firstName, lastName, email, phone, dateFrom, dateTo, 'reserved', totalPrice, variableSymbol, googleEventId, new Date().toISOString()).run();
      } catch (e) {
        console.error('D1 Error:', e);
      }
    }

    // 4. Resend Email Notification
    const resendApiKey = env?.RESEND_API_KEY;
    if (resendApiKey) {
      try {
        const { Resend } = await import('resend');
        const resend = new Resend(resendApiKey);

        // Fetch template from DB
        let emailHtml = `<p>Byla vytvořena nová rezervace pro termín <strong>${dateFrom}</strong> - <strong>${dateTo}</strong>.</p><p>Cena: ${totalPrice} Kč</p><p>Variabilní symbol: ${variableSymbol}</p>`;
        
        if (db) {
          const { results: settings } = await db.prepare("SELECT value FROM settings WHERE key = 'email_template'").all();
          if (settings?.[0]?.value) {
            emailHtml = settings[0].value
              .replace(/{{dateFrom}}/g, new Date(dateFrom).toLocaleDateString('cs-CZ'))
              .replace(/{{dateTo}}/g, new Date(dateTo).toLocaleDateString('cs-CZ'))
              .replace(/{{firstName}}/g, firstName)
              .replace(/{{lastName}}/g, lastName)
              .replace(/{{price}}/g, totalPrice.toString())
              .replace(/{{variableSymbol}}/g, variableSymbol)
              .replace(/\n/g, '<br>');
          }
        }

        await resend.emails.send({
          from: 'Vila Hedvika <info@vila-hedvika.cz>',
          to: [email],
          subject: `Potvrzení rezervace: Vila Hedvika`,
          html: emailHtml,
        });
      } catch (e) {
        console.error('Resend Error:', e);
      }
    }

    return new Response(JSON.stringify({ message: 'Rezervace byla úspěšně vytvořena.' }), { status: 200 });
  } catch (error) {
    console.error('Booking API Crash:', error);
    return new Response(JSON.stringify({ message: 'Server error' }), { status: 500 });
  }
};