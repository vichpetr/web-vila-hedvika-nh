import type { APIRoute } from 'astro';
import { Resend } from 'resend';
import { google } from 'googleapis';

export const POST: APIRoute = async ({ request, locals }) => {
  const data = await request.json();
  const { firstName, lastName, email, phone, dateFrom, dateTo } = data;

  // 1. Basic Validation
  if (!firstName || !lastName || !email || !phone || !dateFrom || !dateTo) {
    return new Response(JSON.stringify({ message: 'Všechna pole jsou povinná.' }), { status: 400 });
  }

  // 2. Database (D1) - Using locals.runtime.env.DB
  // @ts-ignore
  const db = locals.runtime?.env?.DB;
  
  if (db) {
    try {
      await db.prepare(
        'INSERT INTO reservations (first_name, last_name, email, phone, date_from, date_to, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
      ).bind(firstName, lastName, email, phone, dateFrom, dateTo, 'pending', new Date().toISOString()).run();
    } catch (e) {
      console.error('D1 Error:', e);
      return new Response(JSON.stringify({ message: 'Chyba při zápisu do databáze.' }), { status: 500 });
    }
  }

  // 3. Google Calendar Integration (Mocked logic)
  // In production, use GOOGLE_SERVICE_ACCOUNT_KEY and GOOGLE_SERVICE_ACCOUNT_EMAIL
  
  /*
  const auth = new google.auth.GoogleAuth({
    credentials: {
      client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
      private_key: process.env.GOOGLE_SERVICE_ACCOUNT_KEY?.replace(/\\n/g, '\n'),
    },
    scopes: ['https://www.googleapis.com/auth/calendar'],
  });
  const calendar = google.calendar({ version: 'v3', auth });
  // logic to check overlap and insert event
  */

  // 4. Resend Email Notification
  // @ts-ignore
  const resendApiKey = locals.runtime?.env?.RESEND_API_KEY;
  if (resendApiKey) {
    const resend = new Resend(resendApiKey);
    try {
      await resend.emails.send({
        from: 'Vila Hedvika <info@vila-hedvika.cz>',
        to: [email, 'majitel@example.com'],
        subject: `Nová rezervace: ${firstName} ${lastName}`,
        html: `<p>Byla vytvořena nová rezervace pro termín <strong>${dateFrom}</strong> - <strong>${dateTo}</strong>.</p>
               <p>Jméno: ${firstName} ${lastName}<br>Email: ${email}<br>Telefon: ${phone}</p>`,
      });
    } catch (e) {
      console.error('Resend Error:', e);
    }
  }

  return new Response(JSON.stringify({ message: 'Rezervace byla úspěšně vytvořena.' }), { status: 200 });
};
