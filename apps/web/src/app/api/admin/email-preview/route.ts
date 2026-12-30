import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { addDays, toDateOnly, type EmailAudience, type EmailData, type EmailKind } from "@vila-hedvika/shared";
import { EMAIL_TEMPLATES, loadEmailSettings } from "@vila-hedvika/shared/reservation-email";

export const dynamic = "force-dynamic";

/** Renders an e-mail with sample data and the current settings. `type` = kind, or `kind:admin`. */
export async function GET(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const url = new URL(request.url);
    const [kind, audience = 'guest'] = (url.searchParams.get('type') || 'booking').split(':');
    const template = EMAIL_TEMPLATES[kind as EmailKind]?.[audience as EmailAudience];
    if (!template) return new Response('Unknown e-mail', { status: 404 });

    const { env } = getRuntime();
    const lang = url.searchParams.get('lang');
    const today = toDateOnly(new Date());
    const settings = env.DB ? await loadEmailSettings(env.DB) : {};
    const data: EmailData = {
      ...settings,
      firstName: 'Jana',
      lastName: 'Nováková',
      email: 'jana@example.com',
      phone: '+420 777 666 555',
      guests: 4,
      dateFrom: addDays(today, 30),
      dateTo: addDays(today, 33),
      totalPrice: 10500,
      variableSymbol: '2604286726',
      // Relative to the page itself, so the preview shows the images of this very version.
      baseUrl: url.origin,
      lang: lang === 'cs' || lang === 'en' ? lang : null,
      bankAccount: settings.bankAccount || '123456789/0100',
      paymentDueDate: addDays(today, 20),
    };

    const { html, attachments } = await template(data);
    const qr = attachments?.[0];
    const preview = qr
      ? html.replaceAll(`cid:${qr.content_id}`, `data:image/png;base64,${Buffer.from(qr.content).toString('base64')}`)
      : html;
    return new Response(preview, { headers: { 'Content-Type': 'text/html; charset=utf-8' } });
  } catch (error) {
    console.error('Email preview error:', error);
    return new Response('Error generating preview', { status: 500 });
  }
}
