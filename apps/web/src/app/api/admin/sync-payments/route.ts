import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { 
  decrypt, 
  fetchFioTransactionsByPeriod,
  getPaidEmailHtml,
  logAudit
} from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const runtime = getRuntime();
    const db = runtime.env.DB;
    if (!db) return Response.json({ success: false, message: 'No DB' });

    const encryptionKey = runtime.env.FIO_ENCRYPTION_KEY;
    const fioBaseUrl = runtime.env.FIO_BASE_URL;
    if (!encryptionKey) return Response.json({ success: false, message: 'Encryption key missing' });
    if (!fioBaseUrl) return Response.json({ success: false, message: 'Fio Base URL missing' });

    // 1. Get token
    const fioTokenResult = await db.prepare("SELECT value FROM settings WHERE key = 'fio_api_token'").first() as { value: string } | null;
    if (!fioTokenResult || !fioTokenResult.value) {
      await logAudit(db, 'fio_api', 'Manual sync aborted: Fio token not set');
      return Response.json({ success: false, message: 'Fio API token není nastaven v administraci.' }, { status: 400 });
    }

    const token = await decrypt(fioTokenResult.value, encryptionKey);
    if (!token) {
      await logAudit(db, 'fio_api', 'Manual sync error: Token decryption failed');
      return Response.json({ success: false, message: 'Chyba dešifrování tokenu. Kontaktujte správce.' }, { status: 500 });
    }

    // 2. Dates for period (yesterday and today)
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const dateTo = today.toISOString().split('T')[0];
    const dateFrom = yesterday.toISOString().split('T')[0];

    // 3. Fetch and Process
    let processedCount = 0;
    let pairedCount = 0;

    const transactions = await fetchFioTransactionsByPeriod(fioBaseUrl, token, dateFrom, dateTo);
    
    for (const t of transactions) {
      if (t.amount <= 0) continue;

      const existing = await db.prepare("SELECT id FROM payments WHERE fio_id = ?").bind(t.id).first();
      if (existing) continue;

      processedCount++;
      let reservationId: number | null = null;

      if (t.variableSymbol) {
        const res = await db.prepare(
          "SELECT id, price, email, phone, first_name, last_name, date_from, date_to, variable_symbol, google_event_id FROM reservations WHERE variable_symbol = ? AND status = 'reserved'"
        ).bind(t.variableSymbol).first() as any;

        if (res && Math.abs(res.price - t.amount) < 0.01) {
          reservationId = res.id;
          pairedCount++;

          await db.prepare("UPDATE reservations SET status = 'paid' WHERE id = ?").bind(res.id).run();

          // Sync the Google Calendar event (drops the [PENDING] prefix)
          if (runtime.env.GOOGLE_SERVICE_ACCOUNT_EMAIL && runtime.env.GOOGLE_SERVICE_ACCOUNT_KEY && runtime.env.GOOGLE_CALENDAR_ID && res.google_event_id) {
            try {
              const { updateCalendarEvent } = await import('@/lib/calendar');
              await updateCalendarEvent(runtime.env, res.google_event_id, {
                firstName: res.first_name,
                lastName: res.last_name,
                email: res.email,
                phone: res.phone || '',
                dateFrom: res.date_from,
                dateTo: res.date_to,
                status: 'paid'
              });
            } catch (e) {
              console.error('Calendar sync error after payment pairing:', e);
            }
          }

          // Send email to the guest (with post-payment info) and a copy to admins
          if (runtime.env.RESEND_API_KEY) {
            try {
              const { Resend } = await import('resend');
              const resend = new Resend(runtime.env.RESEND_API_KEY);

              const { results: infoRows } = await db.prepare(
                "SELECT key, value FROM settings WHERE key IN ('paid_email_info_cs', 'paid_email_info_en', 'contact_phone')"
              ).all();
              const infoMap = Object.fromEntries((infoRows || []).map((s: any) => [s.key, s.value]));

              const emailData = {
                firstName: res.first_name,
                lastName: res.last_name,
                email: res.email,
                phone: res.phone || '',
                dateFrom: res.date_from,
                dateTo: res.date_to,
                totalPrice: res.price || 0,
                variableSymbol: res.variable_symbol || t.variableSymbol,
                baseUrl: runtime.env.APP_URL || 'https://www.vila-hedvika.net',
                paidInfoCs: infoMap['paid_email_info_cs'] || '',
                paidInfoEn: infoMap['paid_email_info_en'] || '',
                contactPhone: (infoMap['contact_phone'] || '').trim() || undefined
              };
              const emailResponse = await getPaidEmailHtml(emailData);
              await resend.emails.send({
                from: 'Vila Hedvika <info@vila-hedvika.net>',
                to: [res.email],
                subject: `Platba přijata / Payment received: Vila Hedvika`,
                html: emailResponse.html,
              });
              await logAudit(db, 'email', `Sent: Payment confirmation to ${res.email}`, { reservationId: res.id, vs: res.variable_symbol });

              const { results: admins } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all() as { results: { email: string }[] };
              const adminEmails = (admins || []).map(a => a.email);
              if (adminEmails.length > 0) {
                await resend.emails.send({
                  from: 'Vila Hedvika <info@vila-hedvika.net>',
                  to: adminEmails,
                  subject: `PLATBA PŘIJATA: ${res.first_name} ${res.last_name}`,
                  html: emailResponse.html,
                });
              }
            } catch (e: any) {
              await logAudit(db, 'email', `Failed: Payment confirmation to ${res.email}: ${e.message}`, { reservationId: res.id });
            }
          }
        }
      }

      await db.prepare(
        "INSERT INTO payments (fio_id, amount, currency, variable_symbol, date, sender_account, sender_bank, sender_name, reservation_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
      ).bind(t.id, t.amount, t.currency, t.variableSymbol || null, t.date, t.senderAccount || null, t.senderBank || null, t.senderName || null, reservationId, new Date().toISOString()).run();
    }

    await logAudit(db, 'fio_api', `Manual sync successful: ${processedCount} processed, ${pairedCount} paired`, { from: dateFrom, to: dateTo, user: user.email });

    return Response.json({ 
      success: true, 
      processedCount, 
      pairedCount 
    });

  } catch (error: any) {
    console.error('Sync payments API Critical Error:', error);
    const db = getRuntime().env.DB;
    if (db) await logAudit(db, 'fio_api', `Manual sync critical error: ${error.message}`);
    
    return Response.json({ 
      success: false, 
      message: error.message 
    }, { status: 500 });
  }
}
