import { Resend } from 'resend';
import { getThankYouEmailHtml } from '@vila-hedvika/shared';

export interface Env {
  DB: D1Database;
  RESEND_API_KEY: string;
  APP_URL: string;
  CRON_SECRET: string;
}

export default {
  /**
   * Automatic daily trigger
   */
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    ctx.waitUntil(this.processThankYouEmails(env));
  },

  /**
   * Manual trigger via HTTP (protected by secret)
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const authHeader = request.headers.get('Authorization');
    
    const secret = env.CRON_SECRET;
    if (secret && authHeader !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret) {
      return new Response('Unauthorized', { status: 401 });
    }

    await this.processThankYouEmails(env);
    return new Response('Thank you emails processed');
  },

  /**
   * Core logic to find yesterday's guests and send emails
   */
  async processThankYouEmails(env: Env): Promise<void> {
    const db = env.DB;
    if (!db) {
      console.error('Database not available');
      return;
    }

    // 1. Calculate yesterday's date string (YYYY-MM-DD)
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    // 2. Fetch paid reservations that ended yesterday and haven't received a thank you email
    const { results: pendingThankYous } = await db.prepare(
      "SELECT * FROM reservations WHERE date_to = ? AND status = 'paid' AND thank_you_sent = 0"
    ).bind(yesterdayStr).all() as { results: any[] };

    if (!pendingThankYous || pendingThankYous.length === 0) {
      console.log('No pending thank you emails for ' + yesterdayStr);
      return;
    }

    if (!env.RESEND_API_KEY) {
      console.error('Resend key missing');
      return;
    }

    const resend = new Resend(env.RESEND_API_KEY);
    const baseUrl = env.APP_URL || 'https://www.vila-hedvika.net';

    // 3. Send emails
    for (const res of pendingThankYous) {
      try {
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

        // 4. Mark as sent
        await db.prepare("UPDATE reservations SET thank_you_sent = 1 WHERE id = ?")
          .bind(res.id)
          .run();
        
        console.log(`Successfully sent thank you to ${res.email}`);
      } catch (e) {
        console.error(`Failed to send thank you to ${res.email}:`, e);
      }
    }
  }
};
