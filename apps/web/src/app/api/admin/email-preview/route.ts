import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { getClientEmailHtml, getAdminEmailHtml, getPaidEmailHtml, getCancelEmailHtml, getThankYouEmailHtml, EmailData } from "@vila-hedvika/shared";

export const runtime = "edge";

export async function GET(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const url = new URL(request.url);
    const type = url.searchParams.get('type') || 'client';
    const runtime = getRuntime();
    const db = runtime.env.DB;
    const baseUrl = runtime.env.APP_URL || 'https://www.vila-hedvika.net';

    let bankAccount = '123456789/0100';
    let templateCs = '';
    let templateEn = '';

    if (db) {
      const { results: allSettings } = await db.prepare("SELECT * FROM settings WHERE key IN ('bank_account', 'email_template', 'email_template_en')").all();
      const sMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));
      if (sMap['bank_account']) bankAccount = sMap['bank_account'];
      templateCs = sMap['email_template'] || '';
      templateEn = sMap['email_template_en'] || '';
    }

    const sampleData: EmailData = {
      firstName: 'Petr',
      lastName: 'Vích',
      email: 'petr@example.com',
      phone: '+420 777 666 555',
      dateFrom: '2026-05-20',
      dateTo: '2026-05-23',
      totalPrice: 10500,
      variableSymbol: '2604286726',
      baseUrl: baseUrl,
      bankAccount: bankAccount,
      templateCs: templateCs,
      templateEn: templateEn
    };

    let result;
    switch (type) {
      case 'admin':
        result = await getAdminEmailHtml(sampleData);
        break;
      case 'paid':
        result = await getPaidEmailHtml(sampleData);
        break;
      case 'cancel':
        result = await getCancelEmailHtml(sampleData);
        break;
      case 'cancel-admin':
        result = await getCancelEmailHtml(sampleData, true);
        break;
      case 'thank-you':
        result = await getThankYouEmailHtml(sampleData);
        break;
      default:
        result = await getClientEmailHtml(sampleData);
    }

    // Replace cid:qr-payment-code with a placeholder image for preview since we can't show attachments in an iframe easily
    // In a real email client it would work, here we mock it for the admin preview
    let html = result.html;
    if (result.attachments && result.attachments.length > 0) {
      // For the first attachment (QR code)
      const attachment = result.attachments[0];
      const base64 = attachment.content.toString('base64');
      html = html.replace(/cid:qr-payment-code/g, `data:image/png;base64,${base64}`);
    }

    // Add debug info if available
    if (result.debugSpd) {
      html = html.replace('</body>', `<div style="background: #fffbeb; border: 1px solid #fef3c7; padding: 12px; margin: 20px; font-family: monospace; font-size: 11px; color: #92400e; border-radius: 8px;"><strong>DEBUG - QR SPD String:</strong><br>${result.debugSpd}</div></body>`);
    }

    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  } catch (error) {
    console.error('Email preview error:', error);
    return new Response('Error generating preview', { status: 500 });
  }
}
