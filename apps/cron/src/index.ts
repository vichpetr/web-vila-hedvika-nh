import { Resend } from 'resend';
import { 
  getThankYouEmailHtml, 
  getPaidEmailHtml, 
  decrypt, 
  fetchFioTransactionsByPeriod 
} from '@vila-hedvika/shared';

export interface Env {
  DB: D1Database;
  RESEND_API_KEY: string;
  APP_URL: string;
  CRON_SECRET: string;
  FIO_ENCRYPTION_KEY: string;
  FIO_BASE_URL: string;
}

export default {
  /**
   * Automatic daily trigger
   */
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    if (event.cron === '0 9 * * *') {
      // Daily morning routine: thank you emails + payment sync
      ctx.waitUntil(this.processThankYouEmails(env));
      ctx.waitUntil(this.processFioPayments(env));
    } else {
      // Frequent sync: only payments
      ctx.waitUntil(this.processFioPayments(env));
    }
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

    if (url.pathname === '/fio') {
      await this.processFioPayments(env);
      return new Response('Fio payments processed');
    }

    await this.processThankYouEmails(env);
    return new Response('Thank you emails processed');
  },

  /**
   * Fio Bank Integration: Sync payments and pair with reservations
   */
  async processFioPayments(env: Env): Promise<void> {
    const db = env.DB;
    if (!db) return;

    // 1. Get Fio token from settings
    const fioTokenResult = await db.prepare("SELECT value FROM settings WHERE key = 'fio_api_token'").first() as { value: string } | null;
    if (!fioTokenResult || !fioTokenResult.value) {
      console.log('Fio API token not configured in settings');
      return;
    }
    
    const encryptedToken = fioTokenResult.value;
    const token = await decrypt(encryptedToken, env.FIO_ENCRYPTION_KEY);
    if (!token) {
       console.error('Fio token decryption failed');
       return;
    }

    // 2. Fetch transactions for previous and current day
    try {
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const dateTo = today.toISOString().split('T')[0];
      const dateFrom = yesterday.toISOString().split('T')[0];
      
      console.log(`Fetching Fio transactions from ${dateFrom} to ${dateTo}...`);
      const transactions = await fetchFioTransactionsByPeriod(env.FIO_BASE_URL, token, dateFrom, dateTo);
      
      if (transactions.length === 0) {
        console.log('No new Fio transactions in this period');
        return;
      }

      console.log(`Processing ${transactions.length} Fio transactions`);

      for (const t of transactions) {
        // Skip negative amounts (outgoing payments)
        if (t.amount <= 0) continue;

        // 3. Deduplication: Check if already exists in payments table
        const existing = await db.prepare("SELECT id FROM payments WHERE fio_id = ?").bind(t.id).first();
        if (existing) continue;

        // 4. Pairing Logic
        let reservationId: number | null = null;
        if (t.variableSymbol) {
           const res = await db.prepare(
             "SELECT id, status, price, email, first_name, last_name, date_from, date_to FROM reservations WHERE variable_symbol = ? AND status = 'reserved'"
           ).bind(t.variableSymbol).first() as any;
           
           if (res && Math.abs(res.price - t.amount) < 0.01) {
             reservationId = res.id;
             console.log(`Pairing payment ${t.id} with reservation ${res.id}`);
             await db.prepare("UPDATE reservations SET status = 'paid' WHERE id = ?").bind(res.id).run();
             await this.sendPaymentReceivedEmail(env, res);
           }
        }

        // 5. Store payment record
        await db.prepare(
          "INSERT INTO payments (fio_id, amount, currency, variable_symbol, date, sender_account, sender_bank, sender_name, reservation_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(
          t.id, 
          t.amount, 
          t.currency, 
          t.variableSymbol || null, 
          t.date, 
          t.senderAccount || null, 
          t.senderBank || null, 
          t.senderName || null, 
          reservationId, 
          new Date().toISOString()
        ).run();
      }
    } catch (e) {
      console.error('Fio sync error:', e);
    }
  },

  /**
   * Send bilingual payment confirmation email
   */
  async sendPaymentReceivedEmail(env: Env, res: any): Promise<void> {
    if (!env.RESEND_API_KEY) return;

    try {
      const resend = new Resend(env.RESEND_API_KEY);
      const emailData = {
        firstName: res.first_name,
        lastName: res.last_name,
        email: res.email,
        phone: res.phone,
        dateFrom: res.date_from,
        dateTo: res.date_to,
        totalPrice: res.price || 0,
        variableSymbol: res.variable_symbol || '',
        baseUrl: env.APP_URL || 'https://www.vila-hedvika.net'
      };

      const emailResponse = await getPaidEmailHtml(emailData);
      
      await resend.emails.send({
        from: 'Vila Hedvika <info@vila-hedvika.net>',
        to: [res.email],
        subject: `Platba přijata / Payment received: Vila Hedvika`,
        html: emailResponse.html,
      });
      console.log(`Payment confirmation sent to ${res.email}`);
    } catch (e) {
      console.error(`Failed to send payment confirmation to ${res.email}:`, e);
    }
  },

  /**
   * Core logic to find yesterday's guests and send emails
   */
  async processThankYouEmails(env: Env): Promise<void> {
    const db = env.DB;
    if (!db) return;

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];

    const { results: pendingThankYous } = await db.prepare(
      "SELECT * FROM reservations WHERE date_to = ? AND status = 'paid' AND thank_you_sent = 0"
    ).bind(yesterdayStr).all() as { results: any[] };

    if (!pendingThankYous || pendingThankYous.length === 0) return;
    if (!env.RESEND_API_KEY) return;

    const resend = new Resend(env.RESEND_API_KEY);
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
          baseUrl: env.APP_URL || 'https://www.vila-hedvika.net'
        };

        const emailResponse = await getThankYouEmailHtml(emailData);
        await resend.emails.send({
          from: 'Vila Hedvika <info@vila-hedvika.net>',
          to: [res.email],
          subject: `Děkujeme za Vaši návštěvu / Thank you for your visit: Vila Hedvika`,
          html: emailResponse.html,
        });

        await db.prepare("UPDATE reservations SET thank_you_sent = 1 WHERE id = ?").bind(res.id).run();
      } catch (e) {
        console.error(`Failed to send thank you to ${res.email}:`, e);
      }
    }
  }
};
