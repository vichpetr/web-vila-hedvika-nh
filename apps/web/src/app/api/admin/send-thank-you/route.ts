import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { canSendThankYou, thankYouEligibleFrom } from "@vila-hedvika/shared";
import { isMailerConfigured } from "@vila-hedvika/shared/mailer";
import { sendReservationEmail } from "@vila-hedvika/shared/reservation-email";

export const dynamic = "force-dynamic";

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

    // Sent at most once, ever — claim the flag atomically so neither a double-click
    // nor a concurrently running cron can produce a duplicate.
    const claim = await db.prepare(
      "UPDATE reservations SET thank_you_sent = 1 WHERE id = ? AND thank_you_sent = 0"
    ).bind(id).run();
    if (!claim.meta || claim.meta.changes === 0) {
      return Response.json({ message: 'Poděkování už bylo tomuto hostovi odesláno.' }, { status: 400 });
    }

    if (!isMailerConfigured(runtime.env)) {
      await db.prepare("UPDATE reservations SET thank_you_sent = 0 WHERE id = ?").bind(id).run();
      return new Response('SMTP is not configured', { status: 500 });
    }
    if (!await sendReservationEmail(runtime.env, db, 'thank-you', 'guest', res)) {
      // Release the claim so the email can be retried.
      await db.prepare("UPDATE reservations SET thank_you_sent = 0 WHERE id = ?").bind(id).run();
      return Response.json({ message: 'E-mail se nepodařilo odeslat. Důvod najdete v přehledu odeslaných e-mailů.' }, { status: 502 });
    }

    return Response.json({ success: true });

  } catch (error) {
    console.error('Send thank you API error:', error);
    return new Response(null, { status: 500 });
  }
}
