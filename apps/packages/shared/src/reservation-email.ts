import {
  getAutoCancelAdminEmail,
  getAutoCancelEmail,
  getBookingAdminEmail,
  getBookingEmail,
  getCancelAdminEmail,
  getCancelEmail,
  getPaidAdminEmail,
  getPaidEmail,
  getPaymentReminderEmail,
  getThankYouEmail,
  type EmailData,
  type EmailLang,
  type EmailResponse,
} from './email';
import type { EmailAudience, EmailKind } from './email-log';
import { findScheme } from './colorSchemes';
import { sendEmail, type MailerEnv } from './mailer';

type Template = (data: EmailData) => Promise<EmailResponse>;

export const EMAIL_TEMPLATES: Record<EmailKind, { guest: Template; admin?: Template }> = {
  booking: { guest: (data) => getBookingEmail(data), admin: getBookingAdminEmail },
  'booking-updated': { guest: (data) => getBookingEmail(data, true) },
  paid: { guest: getPaidEmail, admin: getPaidAdminEmail },
  'payment-reminder': { guest: getPaymentReminderEmail },
  'auto-cancel': { guest: getAutoCancelEmail, admin: getAutoCancelAdminEmail },
  cancel: { guest: getCancelEmail, admin: getCancelAdminEmail },
  'thank-you': { guest: getThankYouEmail },
};

const SETTINGS = [
  'color_scheme', 'contact_phone', 'bank_account',
  'email_template', 'email_template_en', 'paid_email_info_cs', 'paid_email_info_en',
];

/** The part of the e-mails managed in the administration. */
export async function loadEmailSettings(db: any): Promise<Partial<EmailData>> {
  const { results } = await db.prepare(
    `SELECT key, value FROM settings WHERE key IN (${SETTINGS.map(() => '?').join(', ')})`
  ).bind(...SETTINGS).all();
  const map = Object.fromEntries((results || []).map((s: any) => [s.key, s.value]));
  return {
    scheme: findScheme(map.color_scheme),
    contactPhone: map.contact_phone?.trim() || undefined,
    bankAccount: map.bank_account || '',
    templateCs: map.email_template || '',
    templateEn: map.email_template_en || '',
    paidInfoCs: map.paid_email_info_cs || '',
    paidInfoEn: map.paid_email_info_en || '',
  };
}

const asLang = (value: unknown): EmailLang | null => (value === 'cs' || value === 'en' ? value : null);

/** Language chosen in the guest's profile, else the one the reservation was made in, else both. */
async function getGuestLang(db: any, reservation: any): Promise<EmailLang | null> {
  const user = await db.prepare('SELECT lang FROM users WHERE id = ? OR email = ? ORDER BY id = ? DESC LIMIT 1')
    .bind(reservation.user_id ?? '', reservation.email, reservation.user_id ?? '').first();
  return asLang(user?.lang) ?? asLang(reservation.lang);
}

interface Options {
  qrCodeUrl?: string;
  paymentDueDate?: string;
}

/**
 * Sends one e-mail about a reservation (a row of the `reservations` table) and keeps its
 * record in `email_log`. Never throws; returns whether the mail server accepted it.
 */
export async function sendReservationEmail(
  env: MailerEnv & { APP_URL?: string },
  db: any,
  kind: EmailKind,
  audience: EmailAudience,
  reservation: any,
  options: Options = {},
): Promise<boolean> {
  const id = crypto.randomUUID();
  let isLogged = false;
  const setStatus = async (status: 'sent' | 'failed', error: string | null) => {
    if (!isLogged) return;
    try {
      await db.prepare('UPDATE email_log SET status = ?, status_at = ?, error = ? WHERE message_id = ?')
        .bind(status, new Date().toISOString(), error, id).run();
    } catch (e) {
      console.error('Email log update failed:', e);
    }
  };

  try {
    const template = EMAIL_TEMPLATES[kind][audience];
    if (!template) return false;

    let to = [reservation.email as string];
    if (audience === 'admin') {
      const { results } = await db.prepare("SELECT email FROM users WHERE role = 'admin'").all();
      to = (results || []).map((a: any) => a.email);
      if (to.length === 0) return false;
    }

    const lang = audience === 'admin' ? 'cs' : await getGuestLang(db, reservation);
    const openToken = audience === 'guest' && reservation.open_tracking_consent_at ? crypto.randomUUID() : undefined;
    const email = await template({
      ...await loadEmailSettings(db),
      firstName: reservation.first_name,
      lastName: reservation.last_name,
      email: reservation.email,
      phone: reservation.phone || '',
      guests: reservation.guests,
      dateFrom: reservation.date_from,
      dateTo: reservation.date_to,
      totalPrice: reservation.price || 0,
      variableSymbol: reservation.variable_symbol || '',
      baseUrl: (env.APP_URL || 'https://www.vila-hedvika.net').replace(/\/+$/, ''),
      lang,
      openToken,
      ...options,
    });

    // The guest must get the e-mail even when its record cannot be written.
    try {
      const now = new Date().toISOString();
      await db.prepare(
        `INSERT INTO email_log (created_at, kind, audience, recipient, subject, lang, reservation_id, status, status_at, message_id, open_token)
         VALUES (?, ?, ?, ?, ?, ?, ?, 'sending', ?, ?, ?)`
      ).bind(now, kind, audience, to.join(', '), email.subject, lang, reservation.id ?? null, now, id, openToken ?? null).run();
      isLogged = true;
    } catch (e) {
      console.error('Email log insert failed:', e);
    }

    await sendEmail(env, { id, to, subject: email.subject, html: email.html, attachments: email.attachments });
    await setStatus('sent', null);
    return true;
  } catch (e: any) {
    console.error(`Email failed (${kind}, ${audience}):`, e);
    await setStatus('failed', String(e?.message ?? e).slice(0, 500));
    return false;
  }
}

/** Sends the guest's e-mail and the notice for the owners at once. Returns whether the guest's was accepted. */
export async function sendToGuestAndAdmins(
  env: MailerEnv & { APP_URL?: string },
  db: any,
  kind: EmailKind,
  reservation: any,
  options: Options = {},
): Promise<boolean> {
  const [guest] = await Promise.all([
    sendReservationEmail(env, db, kind, 'guest', reservation, options),
    sendReservationEmail(env, db, kind, 'admin', reservation, options),
  ]);
  return guest;
}
