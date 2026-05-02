import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { 
  decrypt, 
  fetchFioTransactionsByPeriod,
  getPaidEmailHtml,
  logAudit
} from "@vila-hedvika/shared";

export const runtime = "edge";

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
          "SELECT id, price, email, first_name, last_name, date_from, date_to FROM reservations WHERE variable_symbol = ? AND status = 'reserved'"
        ).bind(t.variableSymbol).first() as any;

        if (res && Math.abs(res.price - t.amount) < 0.01) {
          reservationId = res.id;
          pairedCount++;
          
          await db.prepare("UPDATE reservations SET status = 'paid' WHERE id = ?").bind(res.id).run();

          // Send email
          if (runtime.env.RESEND_API_KEY) {
            try {
              const { Resend } = await import('resend');
              const resend = new Resend(runtime.env.RESEND_API_KEY);
              const emailData = {
                firstName: res.first_name,
                lastName: res.last_name,
                email: res.email,
                phone: res.phone || '',
                dateFrom: res.date_from,
                dateTo: res.date_to,
                totalPrice: res.price || 0,
                variableSymbol: res.variable_symbol || t.variableSymbol,
                baseUrl: runtime.env.APP_URL || 'https://www.vila-hedvika.net'
              };
              const emailResponse = await getPaidEmailHtml(emailData);
              await resend.emails.send({
                from: 'Vila Hedvika <info@vila-hedvika.net>',
                to: [res.email],
                subject: `Platba přijata / Payment received: Vila Hedvika`,
                html: emailResponse.html,
              });
              await logAudit(db, 'email', `Sent: Payment confirmation to ${res.email}`, { reservationId: res.id, vs: res.variable_symbol });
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
