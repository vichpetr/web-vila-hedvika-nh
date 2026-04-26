import type { APIRoute } from 'astro';
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request }) => {
  try {
    const data = await request.json();
    const { firstName, lastName, email, phone, dateFrom, dateTo } = data;

    // 1. Basic Validation
    if (!firstName || !lastName || !email || !phone || !dateFrom || !dateTo) {
      return new Response(JSON.stringify({ message: 'Všechna pole jsou povinná.' }), { status: 400 });
    }
// 2. Database (D1)
const db = env?.DB;

if (db) {
  try {
    await db.prepare(
      'INSERT INTO reservations (first_name, last_name, email, phone, date_from, date_to, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    ).bind(firstName, lastName, email, phone, dateFrom, dateTo, 'pending', new Date().toISOString()).run();
  } catch (e) {
    console.error('D1 Error:', e);
  }
}

// 3. Google Calendar Integration
if (env?.GOOGLE_SERVICE_ACCOUNT_EMAIL && env?.GOOGLE_SERVICE_ACCOUNT_KEY && env?.GOOGLE_CALENDAR_ID) {
  try {
    const { createCalendarEvent } = await import('../../lib/calendar');
    await createCalendarEvent(env, { firstName, lastName, email, phone, dateFrom, dateTo });
  } catch (e) {
    console.error('Google Calendar Sync Error:', e);
    // We still return 200 as DB was successful, but log the error
  }
}
    // 4. Resend Email Notification (Dynamic Import)
    const resendApiKey = env?.RESEND_API_KEY;
    if (resendApiKey) {
      try {
        const { Resend } = await import('resend');
        const resend = new Resend(resendApiKey);

        // Fetch template from DB
        let emailHtml = `<p>Byla vytvořena nová rezervace pro termín <strong>${dateFrom}</strong> - <strong>${dateTo}</strong>.</p>`;
        
        if (db) {
          const { results: settings } = await db.prepare("SELECT value FROM settings WHERE key = 'email_template'").all();
          if (settings?.[0]?.value) {
            emailHtml = settings[0].value
              .replace(/{{dateFrom}}/g, new Date(dateFrom).toLocaleDateString('cs-CZ'))
              .replace(/{{dateTo}}/g, new Date(dateTo).toLocaleDateString('cs-CZ'))
              .replace(/{{firstName}}/g, firstName)
              .replace(/{{lastName}}/g, lastName)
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
