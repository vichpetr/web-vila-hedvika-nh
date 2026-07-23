import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { getThankYouEmailHtml, canSendThankYou, thankYouEligibleFrom } from "@vila-hedvika/shared";

export const runtime = "edge";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const { id } = await request.json() as any;
    const runtime = getRuntime();
    const db = runtime.env.DB;

    const res = await db.prepare("SELECT * FROM reservations WHERE id = ?").bind(id).first() as any;
    if (!res) return new Response("Reservation not found", { status: 404 });

    // The thank-you email may go out no earlier than 24 hours after the end of the
    // stay — the manual button must not beat the guest to the checkout.
    if (!canSendThankYou(res.date_to)) {
      const eligibleFrom = thankYouEligibleFrom(res.date_to);
      return Response.json({
        message: `Poděkování lze odeslat nejdříve 24 hodin po ukončení pobytu (od ${eligibleFrom.toLocaleString('cs-CZ', { timeZone: 'Europe/Prague' })}).`,
      }, { status: 400 });
    }

    const { Resend } = await import('resend');
    if (!runtime.env.RESEND_API_KEY) return new Response('Resend key missing', { status: 500 });
    const resend = new Resend(runtime.env.RESEND_API_KEY);
    const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

    const emailData = {
      firstName: res.first_name,
      lastName: res.last_name,
      email: res.email,
      phone: res.phone,
      dateFrom: res.date_from,
      dateTo: res.date_to,
      totalPrice: res.price || 0,
      variableSymbol: res.variable_symbol || '',
      baseUrl
    };

    const emailResponse = await getThankYouEmailHtml(emailData);
    
    await resend.emails.send({
      from: 'Vila Hedvika <info@vila-hedvika.net>',
      to: [res.email],
      subject: `Děkujeme za Vaši návštěvu: Vila Hedvika`,
      html: emailResponse.html,
    });

    await db.prepare("UPDATE reservations SET thank_you_sent = 1 WHERE id = ?")
      .bind(id)
      .run();

    return Response.json({ success: true });

  } catch (error) {
    console.error('Send thank you API error:', error);
    return new Response(null, { status: 500 });
  }
}
