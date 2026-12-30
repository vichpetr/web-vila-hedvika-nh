import { isMailerConfigured, sendEmail } from '@vila-hedvika/shared/mailer';
import {
  getThankYouEmailHtml,
  getPaidEmailHtml,
  decrypt,
  fetchFioTransactionsByPeriod,
  logAudit,
  purgeAuditLogs,
  AUDIT_LOG_RETENTION_DAYS,
  getCachedReviewsData,
  refreshReviewsCache,
  handleMcpMessage,
  canSendThankYou,
  PREVIEW_LOGIN_PATH,
  getPreviewCallbackUrl
} from '@vila-hedvika/shared';
import { routeByDomain } from './hosts';

export interface Env {
  DB: D1Database;
  BUCKET: R2Bucket;
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
  APP_URL: string;
  CRON_SECRET: string;
  FIO_ENCRYPTION_KEY: string;
  FIO_BASE_URL: string;
  GOOGLE_PLACE_ID?: string;
  GOOGLE_API_KEY?: string;
  FIRMY_PROFILE_URL?: string;
}

const REVIEWS_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
};

/** Edge cache lifetime for /reviews. The payload is refreshed once a day by cron. */
const REVIEWS_EDGE_TTL_SECONDS = 6 * 60 * 60;

const reviewsConfig = (env: Env) => ({
  googlePlaceId: env.GOOGLE_PLACE_ID,
  googleApiKey: env.GOOGLE_API_KEY,
  firmyProfileUrl: env.FIRMY_PROFILE_URL,
});

export default {
  /**
   * Automatic cron trigger
   */
  async scheduled(event: ScheduledEvent, env: Env, ctx: ExecutionContext): Promise<void> {
    console.log(`Cron triggered at ${new Date().toISOString()} with schedule: ${event.cron}`);
    
    // Heartbeat into the audit log — but not for the 5-minute trigger, which would
    // bury everything else under ~8.6k rows a month. That run logs its own Fio result.
    if (event.cron !== '*/5 * * * *') {
      ctx.waitUntil(logAudit(env.DB, 'system', `Cron triggered: ${event.cron}`));
    }

    if (event.cron === '0 9 * * *') {
      // Daily morning routine: thank you emails + payment sync + payment lifecycle
      // (reminders / auto-cancel) + R2 cleanup
      ctx.waitUntil(this.processThankYouEmails(env));
      ctx.waitUntil(this.processFioPayments(env));
      ctx.waitUntil(this.processPaymentLifecycle(env));
      ctx.waitUntil(this.cleanupObsoleteQrCodes(env));
      ctx.waitUntil(this.refreshReviews(env));
    } else if (event.cron === '15 3 * * 1') {
      // Weekly: drop audit log entries past the retention window
      ctx.waitUntil(this.cleanupAuditLogs(env));
    } else {
      // All other triggers (e.g. every 5-10 minutes) only sync payments
      ctx.waitUntil(this.processFioPayments(env));
    }
  },

  /**
   * Manual trigger via HTTP (protected by secret)
   */
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);

    const route = routeByDomain(url);
    if (route === 'not-found') return new Response('Not Found', { status: 404 });
    if (route !== 'serve') {
      return new Response(null, { status: 308, headers: { Location: route, ...REVIEWS_CORS } });
    }

    // Public reviews endpoint (Google + Mapy.cz), served from this worker so the
    // frontend has a single reviews API. No secret — reviews are public.
    if (url.pathname === '/reviews') {
      if (request.method === 'OPTIONS') {
        return new Response(null, { headers: REVIEWS_CORS });
      }
      // Two layers, because a Worker response is NOT edge-cached just by carrying
      // Cache-Control — that header only ever reached the browser. The Cache API keeps
      // most requests out of the Worker body; the D1 payload underneath means even a
      // cache miss costs no Google Places call.
      const cache = caches.default;
      const hit = await cache.match(request);
      if (hit) return hit;

      const data = await getCachedReviewsData(env.DB, reviewsConfig(env));
      const response = new Response(JSON.stringify(data), {
        headers: {
          'Content-Type': 'application/json',
          'Cache-Control': `public, max-age=3600, s-maxage=${REVIEWS_EDGE_TTL_SECONDS}`,
          ...REVIEWS_CORS,
        },
      });
      ctx.waitUntil(cache.put(request, response.clone()));
      return response;
    }

    // Public MCP endpoint (JSON-RPC 2.0, Streamable HTTP). Read-only public data,
    // so no auth — same reasoning as /reviews. Advertised via
    // /.well-known/mcp/server-card.json on the website.
    if (url.pathname === '/mcp') {
      if (request.method === 'OPTIONS') {
        return new Response(null, {
          headers: { ...REVIEWS_CORS, 'Access-Control-Allow-Headers': 'Content-Type' },
        });
      }
      if (request.method !== 'POST') {
        return new Response('Method Not Allowed', { status: 405, headers: REVIEWS_CORS });
      }
      const mcpConfig = {
        siteUrl: (env.APP_URL || 'https://www.vila-hedvika.net').replace(/\/+$/, ''),
        ...reviewsConfig(env),
        // Same cached payload the /reviews endpoint serves — this endpoint is public
        // and unauthenticated, so it must never be a way to spend Places calls.
        getReviews: () => getCachedReviewsData(env.DB, reviewsConfig(env)),
      };
      let payload: unknown;
      try {
        payload = await request.json();
      } catch {
        return new Response(
          JSON.stringify({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }),
          { status: 400, headers: { 'Content-Type': 'application/json', ...REVIEWS_CORS } },
        );
      }
      // A client may batch messages in an array.
      const messages = Array.isArray(payload) ? payload : [payload];
      const responses = (
        await Promise.all(messages.map((m) => handleMcpMessage(m as never, mcpConfig)))
      ).filter((r): r is object => r !== null);

      if (responses.length === 0) {
        return new Response(null, { status: 202, headers: REVIEWS_CORS });
      }
      return new Response(JSON.stringify(Array.isArray(payload) ? responses : responses[0]), {
        headers: { 'Content-Type': 'application/json', ...REVIEWS_CORS },
      });
    }

    // Shared Google login redirect for all web previews (see shared/src/preview-login.ts).
    if (url.pathname === PREVIEW_LOGIN_PATH) {
      const target = getPreviewCallbackUrl(url.searchParams);
      if (!target) return new Response('Unknown preview', { status: 400 });
      return new Response(null, {
        status: 302,
        headers: { Location: target, 'Cache-Control': 'no-store', 'Referrer-Policy': 'no-referrer' },
      });
    }

    const authHeader = request.headers.get('Authorization');

    const secret = env.CRON_SECRET;
    if (secret && authHeader !== `Bearer ${secret}` && url.searchParams.get('secret') !== secret) {
      return new Response('Unauthorized', { status: 401 });
    }

    if (url.pathname === '/fio') {
      await this.processFioPayments(env);
      return new Response('Fio payments processed');
    }

    if (url.pathname === '/payment-lifecycle') {
      await this.processPaymentLifecycle(env);
      return new Response('Payment lifecycle processed');
    }

    if (url.pathname === '/audit-cleanup') {
      await this.cleanupAuditLogs(env);
      return new Response('Audit log cleanup processed');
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
      await logAudit(db, 'fio_api', 'Sync aborted: Fio token not configured');
      return;
    }
    
    const encryptedToken = fioTokenResult.value;
    const token = await decrypt(encryptedToken, env.FIO_ENCRYPTION_KEY);
    if (!token) {
       await logAudit(db, 'fio_api', 'Sync error: Fio token decryption failed');
       return;
    }

    // 2. Fetch transactions for previous and current day
    try {
      const today = new Date();
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      
      const dateTo = today.toISOString().split('T')[0];
      const dateFrom = yesterday.toISOString().split('T')[0];
      
      const transactions = await fetchFioTransactionsByPeriod(env.FIO_BASE_URL, token, dateFrom, dateTo);
      
      if (transactions.length === 0) {
        // No audit entry — this is the normal outcome of the 5-minute run and would
        // otherwise be the bulk of the log. Errors and aborts below still get logged.
        console.log(`Fio sync: no new transactions from ${dateFrom} to ${dateTo}`);
        return;
      }

      let processedCount = 0;
      let pairedCount = 0;

      for (const t of transactions) {
        if (t.amount <= 0) continue;

        const existing = await db.prepare("SELECT id FROM payments WHERE fio_id = ?").bind(t.id).first();
        if (existing) continue;

        processedCount++;
        let reservationId: number | null = null;
        if (t.variableSymbol) {
           const res = await db.prepare(
             "SELECT id, status, price, email, first_name, last_name, date_from, date_to FROM reservations WHERE variable_symbol = ? AND status = 'reserved'"
           ).bind(t.variableSymbol).first() as any;
           
           if (res && Math.abs(res.price - t.amount) < 0.01) {
             reservationId = res.id;
             pairedCount++;
             await db.prepare("UPDATE reservations SET status = 'paid' WHERE id = ?").bind(res.id).run();
             await this.sendPaymentReceivedEmail(env, res);
           }
        }

        await db.prepare(
          "INSERT INTO payments (fio_id, amount, currency, variable_symbol, date, sender_account, sender_bank, sender_name, reservation_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
        ).bind(t.id, t.amount, t.currency, t.variableSymbol || null, t.date, t.senderAccount || null, t.senderBank || null, t.senderName || null, reservationId, new Date().toISOString()).run();
      }

      // Same reasoning: a run that changed nothing (all transactions already known)
      // is the steady state, not an event worth an audit row.
      if (processedCount > 0) {
        await logAudit(db, 'fio_api', `Sync successful: ${processedCount} processed, ${pairedCount} paired`, { from: dateFrom, to: dateTo });
      } else {
        console.log(`Fio sync: ${transactions.length} transactions, none new (${dateFrom} – ${dateTo})`);
      }

    } catch (e: any) {
      await logAudit(db, 'fio_api', `Sync critical error: ${e.message}`);
    }
  },

  /**
   * Send bilingual payment confirmation email to the guest (including the
   * post-payment info, e.g. the key box code) and a copy to the admins.
   */
  async sendPaymentReceivedEmail(env: Env, res: any): Promise<void> {
    if (!isMailerConfigured(env)) return;

    try {

      const { results: infoRows } = await env.DB.prepare(
        "SELECT key, value FROM settings WHERE key IN ('paid_email_info_cs', 'paid_email_info_en', 'contact_phone')"
      ).all();
      const infoMap = Object.fromEntries((infoRows || []).map((s: any) => [s.key, s.value]));

      const emailData = {
        firstName: res.first_name,
        lastName: res.last_name,
        email: res.email,
        phone: res.phone,
        dateFrom: res.date_from,
        dateTo: res.date_to,
        totalPrice: res.price || 0,
        variableSymbol: res.variable_symbol || '',
        baseUrl: env.APP_URL || 'https://www.vila-hedvika.net',
        paidInfoCs: infoMap['paid_email_info_cs'] || '',
        paidInfoEn: infoMap['paid_email_info_en'] || '',
        contactPhone: (infoMap['contact_phone'] || '').trim() || undefined,
      };

      const emailResponse = await getPaidEmailHtml(emailData);

      await sendEmail(env, {
        to: [res.email],
        subject: `Platba přijata / Payment received: Vila Hedvika`,
        html: emailResponse.html,
      });

      await logAudit(env.DB, 'email', `Sent: Payment confirmation to ${res.email}`, { reservationId: res.id, vs: res.variable_symbol });

      const { results: admins } = await env.DB.prepare("SELECT email FROM users WHERE role = 'admin'").all() as { results: { email: string }[] };
      const adminEmails = (admins || []).map(a => a.email);
      if (adminEmails.length > 0) {
        await sendEmail(env, {
          to: adminEmails,
          subject: `PLATBA PŘIJATA: ${res.first_name} ${res.last_name}`,
          html: emailResponse.html,
        });
        await logAudit(env.DB, 'email', `Sent: Payment confirmation copy to admins`, { reservationId: res.id });
      }
    } catch (e: any) {
      await logAudit(env.DB, 'email', `Failed: Payment confirmation to ${res.email}: ${e.message}`, { reservationId: res.id });
    }
  },

  /**
   * Payment reminders, automatic cancellation of unpaid reservations and Google
   * Calendar repair run inside the web app (it holds the Google credentials);
   * this worker only triggers the endpoint daily.
   */
  async processPaymentLifecycle(env: Env): Promise<void> {
    try {
      const baseUrl = (env.APP_URL || 'https://www.vila-hedvika.net').replace(/\/+$/, '');
      const response = await fetch(`${baseUrl}/api/cron/payment-lifecycle`, {
        headers: { Authorization: `Bearer ${env.CRON_SECRET}` },
      });
      const body = await response.text();
      await logAudit(env.DB, 'system', `Payment lifecycle run: HTTP ${response.status}`, { body: body.slice(0, 500) });
    } catch (e: any) {
      await logAudit(env.DB, 'system', `Payment lifecycle trigger failed: ${e.message}`);
    }
  },

  /**
   * Send the post-stay thank-you emails. Never earlier than 24 hours after the end
   * of the stay (canSendThankYou); a 14-day lookback catches runs that were missed.
   */
  async processThankYouEmails(env: Env): Promise<void> {
    const db = env.DB;
    if (!db) return;

    const now = new Date();
    const today = now.toISOString().split('T')[0];
    const lookbackStart = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const { results: candidates } = await db.prepare(
      "SELECT * FROM reservations WHERE date_to <= ? AND date_to >= ? AND status = 'paid' AND thank_you_sent = 0"
    ).bind(today, lookbackStart).all() as { results: any[] };

    const pendingThankYous = (candidates || []).filter(res => canSendThankYou(res.date_to, now));

    if (pendingThankYous.length === 0) return;

    const phoneRow = await db.prepare("SELECT value FROM settings WHERE key = 'contact_phone'").first() as { value: string } | null;
    const contactPhone = phoneRow?.value?.trim() || undefined;
    if (!isMailerConfigured(env)) return;

    for (const res of pendingThankYous) {
      // Claim the flag atomically BEFORE sending: if another trigger (web endpoint,
      // manual run, admin button) already sent or is sending, this is a no-op and
      // the guest never gets the email twice.
      const claim = await db.prepare(
        "UPDATE reservations SET thank_you_sent = 1 WHERE id = ? AND thank_you_sent = 0"
      ).bind(res.id).run();
      if (!claim.meta || claim.meta.changes === 0) continue;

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
          baseUrl: env.APP_URL || 'https://www.vila-hedvika.net',
          contactPhone
        };

        const emailResponse = await getThankYouEmailHtml(emailData);
        await sendEmail(env, {
          to: [res.email],
          subject: `Děkujeme za Vaši návštěvu / Thank you for your visit: Vila Hedvika`,
          html: emailResponse.html,
        });

        await logAudit(db, 'email', `Sent: Thank you email to ${res.email}`, { reservationId: res.id });
      } catch (e: any) {
        // Release the claim so the next run can retry.
        await db.prepare("UPDATE reservations SET thank_you_sent = 0 WHERE id = ?").bind(res.id).run();
        await logAudit(db, 'email', `Failed: Thank you email to ${res.email}: ${e.message}`, { reservationId: res.id });
      }
    }
  },

  /**
   * Daily refresh of the cached reviews payload. This is the only scheduled place that
   * spends a Google Places call — roughly 30 a month, well inside the free allowance.
   */
  async refreshReviews(env: Env): Promise<void> {
    if (!env.DB) return;
    try {
      const data = await refreshReviewsCache(env.DB, reviewsConfig(env));
      const googleError = data.sources.google.error;
      if (googleError) {
        await logAudit(env.DB, 'system', `Reviews refresh: Google source failed (${googleError})`);
      }
    } catch (e: any) {
      await logAudit(env.DB, 'system', `Reviews refresh error: ${e.message}`);
    }
  },

  /**
   * Audit log retention: delete entries older than AUDIT_LOG_RETENTION_DAYS.
   * Runs weekly — the 5-minute Fio trigger alone writes ~9k rows a month.
   */
  async cleanupAuditLogs(env: Env): Promise<void> {
    const db = env.DB;
    if (!db) return;

    try {
      const deletedCount = await purgeAuditLogs(db);
      if (deletedCount > 0) {
        await logAudit(
          db,
          'system',
          `Audit cleanup: Deleted ${deletedCount} entries older than ${AUDIT_LOG_RETENTION_DAYS} days`
        );
      }
    } catch (e: any) {
      await logAudit(db, 'system', `Audit cleanup error: ${e.message}`);
    }
  },

  /**
   * Remove QR codes from R2 storage that are older than 14 days after accommodation
   */
  async cleanupObsoleteQrCodes(env: Env): Promise<void> {
    const db = env.DB;
    const bucket = env.BUCKET;

    if (!bucket) {
      await logAudit(db, 'system', 'R2 Cleanup aborted: BUCKET binding not found');
      return;
    }

    try {
      const objects = await bucket.list();
      let deletedCount = 0;

      for (const obj of objects.objects) {
        // Filename format: qr-platba-[VS].png
        const match = obj.key.match(/qr-platba-(\d+)\.png/);
        if (!match) continue;

        const variableSymbol = match[1];
        
        // Find reservation and its date_to
        const reservation = await db.prepare(
          "SELECT date_to FROM reservations WHERE variable_symbol = ?"
        ).bind(variableSymbol).first() as { date_to: string } | null;

        if (reservation) {
          const dateTo = new Date(reservation.date_to);
          const fourteenDaysAfter = new Date(dateTo);
          fourteenDaysAfter.setDate(dateTo.getDate() + 14);

          if (new Date() > fourteenDaysAfter) {
            await bucket.delete(obj.key);
            deletedCount++;
          }
        } else {
          // If reservation doesn't exist anymore, we can also delete the QR code
          await bucket.delete(obj.key);
          deletedCount++;
        }
      }

      if (deletedCount > 0) {
        await logAudit(db, 'system', `R2 Cleanup: Deleted ${deletedCount} obsolete QR codes`);
      }
    } catch (e: any) {
      await logAudit(db, 'system', `R2 Cleanup error: ${e.message}`);
    }
  }
};
