import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
	const user = locals.user;
	if (!user) {
		return new Response(null, { status: 401 });
	}

	const { id } = await request.json();
  const db = env.DB;

	try {
    // 1. Security: Ensure user owns this reservation or is admin
    const reservation = await db.prepare("SELECT * FROM reservations WHERE id = ?").bind(id).first() as any;
    
    if (!reservation) {
      return new Response(JSON.stringify({ error: "Reservation not found" }), { status: 404 });
    }

    if (reservation.user_id !== user.id && reservation.email !== user.email && user.role !== 'admin') {
      return new Response(JSON.stringify({ error: "Unauthorized" }), { status: 403 });
    }

    // 2. Remove from Google Calendar
    if (env?.GOOGLE_SERVICE_ACCOUNT_EMAIL && env?.GOOGLE_SERVICE_ACCOUNT_KEY && env?.GOOGLE_CALENDAR_ID && reservation.google_event_id) {
      try {
        const { deleteCalendarEvent } = await import('../../../lib/calendar');
        await deleteCalendarEvent(env, reservation.google_event_id);
      } catch (calendarError) {
        console.error('Google Calendar Sync Error during cancel:', calendarError);
      }
    }

    // 3. Update Status in DB
		await db.prepare("UPDATE reservations SET status = 'cancelled' WHERE id = ?")
			.bind(id)
			.run();

    // 4. Notify Landlords (Admins)
    const resendApiKey = env?.RESEND_API_KEY;
    if (resendApiKey) {
      try {
        const { Resend } = await import('resend');
        const resend = new Resend(resendApiKey);

        // Fetch all admins
        const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all();
        const adminEmails = (admins || []).map((a: any) => a.email);

        if (adminEmails.length > 0) {
          const startDate = new Date(reservation.date_from).toLocaleDateString('cs-CZ');
          const endDate = new Date(reservation.date_to).toLocaleDateString('cs-CZ');
          
          await resend.emails.send({
            from: 'Vila Hedvika <info@vila-hedvika.cz>',
            to: adminEmails,
            subject: `ZRUŠENÍ REZERVACE: ${reservation.first_name} ${reservation.last_name}`,
            html: `
              <h1>Rezervace byla zrušena</h1>
              <p>Host <strong>${reservation.first_name} ${reservation.last_name}</strong> zrušil svou rezervaci.</p>
              <ul>
                <li><strong>Termín:</strong> ${startDate} - ${endDate}</li>
                <li><strong>Email:</strong> ${reservation.email}</li>
                <li><strong>Telefon:</strong> ${reservation.phone}</li>
                <li><strong>Cena:</strong> ${reservation.price} Kč</li>
                <li><strong>Variabilní symbol:</strong> ${reservation.variable_symbol}</li>
              </ul>
              <p><a href="${env.APP_URL || 'https://vila-hedvika.cz'}/admin">Přejít do administrace</a></p>
            `,
          });
        }
      } catch (e) {
        console.error('Resend Notification Error:', e);
      }
    }

		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
    console.error('Cancel reservation API error:', e);
		return new Response(null, { status: 500 });
	}
};