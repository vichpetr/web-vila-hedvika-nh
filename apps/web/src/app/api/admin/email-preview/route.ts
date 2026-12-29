import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { getClientEmailHtml, getAdminEmailHtml, getPaidEmailHtml, getCancelEmailHtml, getThankYouEmailHtml, getPaymentReminderEmailHtml, getAutoCancelEmailHtml, EmailData } from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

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

    let paidInfoCs = '';
    let paidInfoEn = '';
    let contactPhone = '';

    if (db) {
      const { results: allSettings } = await db.prepare("SELECT * FROM settings WHERE key IN ('bank_account', 'email_template', 'email_template_en', 'paid_email_info_cs', 'paid_email_info_en', 'contact_phone')").all();
      const sMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));
      if (sMap['bank_account']) bankAccount = sMap['bank_account'];
      templateCs = sMap['email_template'] || '';
      templateEn = sMap['email_template_en'] || '';
      paidInfoCs = sMap['paid_email_info_cs'] || '';
      paidInfoEn = sMap['paid_email_info_en'] || '';
      contactPhone = (sMap['contact_phone'] || '').trim();
    }

    const sampleData: EmailData = {
      firstName: 'Petr',
      lastName: 'Vích',
      email: 'petr@example.com',
      phone: '+420 777 666 555',
      guests: 4,
      dateFrom: '2026-05-20',
      dateTo: '2026-05-23',
      totalPrice: 10500,
      variableSymbol: '2604286726',
      baseUrl: baseUrl,
      bankAccount: bankAccount,
      templateCs: templateCs,
      templateEn: templateEn,
      paymentDueDate: '2026-05-10',
      paidInfoCs: paidInfoCs,
      paidInfoEn: paidInfoEn,
      contactPhone: contactPhone || undefined
    };

    // For client/default type, we can generate a mock QR code data URL
    if (type === 'client' || type === 'default') {
      const { generateQrCodeBuffer } = await import('@vila-hedvika/shared');
      const qrResult = await generateQrCodeBuffer(bankAccount, 10500, '2604286726');
      if (qrResult) {
        sampleData.qrCodeUrl = `data:image/png;base64,${qrResult.buffer.toString('base64')}`;
      }
    }

    let result;
    switch (type) {
      case 'admin':
        result = await getAdminEmailHtml(sampleData);
        break;
      case 'paid':
        result = await getPaidEmailHtml(sampleData);
        break;
      case 'payment-reminder':
        result = await getPaymentReminderEmailHtml(sampleData);
        break;
      case 'auto-cancel':
        result = await getAutoCancelEmailHtml(sampleData);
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
    let html = result.html;
    if (!sampleData.qrCodeUrl && result.attachments && result.attachments.length > 0) {
      // For the first attachment (QR code)
      const attachment = result.attachments[0];
      const base64 = attachment.content.toString('base64');
      html = html.replace(/cid:qr-payment-code/g, `data:image/png;base64,${base64}`);
    }

    return new Response(html, {
      headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
  } catch (error) {
    console.error('Email preview error:', error);
    return new Response('Error generating preview', { status: 500 });
  }
}
