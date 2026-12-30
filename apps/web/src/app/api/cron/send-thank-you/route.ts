import { getRuntime } from "@/lib/cloudflare";
import { canSendThankYou } from "@vila-hedvika/shared";
import { isMailerConfigured } from "@vila-hedvika/shared/mailer";
import { sendReservationEmail } from "@vila-hedvika/shared/reservation-email";

export const dynamic = "force-dynamic";

/**
 * Daily cron job to send thank you emails to guests who left yesterday.
 * Can be triggered via CRON or manually via GET (with secret)
 */
export async function GET(request: Request) {
  try {
    const url = new URL(request.url);
    const authHeader = request.headers.get('Authorization');
    const runtime = getRuntime();
    
    // Simple secret protection for manual triggers
    // In production, configure CRON_SECRET in Cloudflare Dashboard
    const secret = runtime.env.CRON_SECRET;
    if (secret && authHeader !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret) {
      return new Response('Unauthorized', { status: 401 });
    }

    const db = runtime.env.DB;
    if (!db) return new Response('Database not available', { status: 500 });

    // 1. Candidates: paid, ended within the last 14 days, thank-you not sent yet.
    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const lookbackStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const { results: candidates } = await db.prepare(
      "SELECT * FROM reservations WHERE date_to <= ? AND date_to >= ? AND status = 'paid' AND thank_you_sent = 0"
    ).bind(today, lookbackStart).all() as { results: any[] };

    // 2. Never send earlier than 24 hours after the end of the stay.
    const pendingThankYous = (candidates || []).filter(res => canSendThankYou(res.date_to, now));

    if (pendingThankYous.length === 0) {
      return Response.json({ message: 'No pending thank you emails as of ' + today });
    }

    if (!isMailerConfigured(runtime.env)) return new Response('SMTP is not configured', { status: 500 });

    let successCount = 0;
    let errorCount = 0;

    // 3. Send emails
    for (const res of pendingThankYous) {
      // Claim the flag atomically BEFORE sending — another trigger (cron worker,
      // admin button) may be processing the same reservation at the same time.
      const claim = await db.prepare(
        "UPDATE reservations SET thank_you_sent = 1 WHERE id = ? AND thank_you_sent = 0"
      ).bind(res.id).run();
      if (!claim.meta || claim.meta.changes === 0) continue;

      if (await sendReservationEmail(runtime.env, db, 'thank-you', 'guest', res)) {
        successCount++;
      } else {
        // Release the claim so the next run can retry.
        await db.prepare("UPDATE reservations SET thank_you_sent = 0 WHERE id = ?").bind(res.id).run();
        errorCount++;
      }
    }

    return Response.json({
      message: `Processed thank you emails as of ${today}`,
      successCount,
      errorCount
    });

  } catch (error) {
    console.error('Thank you cron error:', error);
    return new Response('Internal error', { status: 500 });
  }
}
