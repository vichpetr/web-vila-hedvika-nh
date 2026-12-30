import qrcode from 'qrcode-generator';
import { findScheme, DEFAULT_SCHEME, type ColorScheme } from './colorSchemes';

export type EmailLang = 'cs' | 'en';

export interface EmailData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** Number of people staying; missing on reservations made before the field existed. */
  guests?: number | null;
  dateFrom: string;
  dateTo: string;
  totalPrice: number;
  variableSymbol: string;
  baseUrl: string;
  /** Language of the guest; without it the e-mail carries both languages. */
  lang?: EmailLang | null;
  /** Colour scheme of the website; falls back to the default one. */
  scheme?: ColorScheme;
  bankAccount?: string;
  templateCs?: string;
  templateEn?: string;
  qrCodeUrl?: string;
  /** Date (YYYY-MM-DD) by which the payment must arrive, else the reservation is cancelled. */
  paymentDueDate?: string;
  /** Extra info sent to the guest once the payment arrives (key box code etc.). */
  paidInfoCs?: string;
  paidInfoEn?: string;
  /** Admin-managed contact phone (settings key contact_phone); falls back to CONTACT_PHONE. */
  contactPhone?: string;
  /** Set only with the guest's consent: the opening of the e-mail is recorded under this token. */
  openToken?: string;
}

export interface EmailResponse {
  subject: string;
  html: string;
  attachments?: { filename: string; content: Uint8Array; content_id?: string }[];
}

/** Default owner's phone; the live value is admin-managed (settings key contact_phone). */
export const CONTACT_PHONE = '+420 733 571 927';

type Texts = Record<EmailLang, string>;

const LOCALES: Texts = { cs: 'cs-CZ', en: 'en-GB' };
const FONT = "Figtree, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** The house runs on Czech time, whatever the time zone of the server is. */
/** Hard spaces, so that a date never breaks across lines. */
const formatDate = (value: string, lang: EmailLang) =>
  new Date(value).toLocaleDateString(LOCALES[lang], {
    day: 'numeric', month: lang === 'cs' ? 'numeric' : 'short', year: 'numeric', timeZone: 'Europe/Prague',
  }).replace(/\s/g, '\u00a0');

const formatPrice = (price: number, lang: EmailLang) =>
  `${price.toLocaleString(LOCALES[lang])} ${lang === 'cs' ? 'Kč' : 'CZK'}`;

const langsOf = (data: EmailData): EmailLang[] => (data.lang ? [data.lang] : ['cs', 'en']);

/** Short texts side by side in a bilingual e-mail; identical ones only once. */
const say = (data: EmailData, texts: Texts) =>
  [...new Set(langsOf(data).map((lang) => texts[lang]))].join(' / ');

const stay = (data: EmailData, lang: EmailLang) =>
  `<strong>${formatDate(data.dateFrom, lang)} – ${formatDate(data.dateTo, lang)}</strong>`;

const colorsOf = (data: EmailData) => (data.scheme ?? findScheme(DEFAULT_SCHEME)).colors;

const paragraph = (text: string) => `<p style="margin: 0 0 16px;">${text}</p>`;

function phoneLink(data: EmailData) {
  const phone = data.contactPhone || CONTACT_PHONE;
  return `<a href="tel:${phone.replace(/\s/g, '')}" style="color: ${colorsOf(data).brand}; white-space: nowrap;">${escapeHtml(phone)}</a>`;
}

const button = (data: EmailData, href: string, label: string) => {
  const c = colorsOf(data);
  return `<a href="${href}" style="display: inline-block; margin: 0 8px 12px 0; padding: 13px 24px; border-radius: 4px; background-color: ${c.brand}; color: #ffffff; font-weight: 700; text-decoration: none;">${label}</a>`;
};

/** Pale box with a list of labelled values. */
function facts(data: EmailData, title: string, rows: [label: string, value: string][]) {
  const c = colorsOf(data);
  return `
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin: 8px 0 24px; background-color: ${c.tint}; border-radius: 6px;">
      <tr><td colspan="2" style="padding: 20px 24px 8px; font-size: 18px; font-weight: 700; color: ${c['stone-900']};">${title}</td></tr>
      ${rows.map(([label, value], i) => `
      <tr>
        <td width="45%" valign="top" style="padding: 6px 12px ${i === rows.length - 1 ? 20 : 6}px 24px; color: ${c['stone-600']};">${label}</td>
        <td valign="top" style="padding: 6px 24px ${i === rows.length - 1 ? 20 : 6}px 0; font-weight: 700; color: ${c['stone-900']};">${value}</td>
      </tr>`).join('')}
    </table>`;
}

function stayFacts(data: EmailData) {
  const both = (value: (lang: EmailLang) => string) => say(data, { cs: value('cs'), en: value('en') });
  const rows: [string, string][] = [
    [say(data, { cs: 'Příjezd', en: 'Arrival' }), both((l) => formatDate(data.dateFrom, l))],
    [say(data, { cs: 'Odjezd', en: 'Departure' }), both((l) => formatDate(data.dateTo, l))],
  ];
  if (data.guests != null) rows.push([say(data, { cs: 'Počet osob', en: 'Guests' }), String(data.guests)]);
  return facts(data, say(data, { cs: 'Váš pobyt', en: 'Your stay' }), rows);
}

function paymentFacts(data: EmailData) {
  const both = (value: (lang: EmailLang) => string) => say(data, { cs: value('cs'), en: value('en') });
  const rows: [string, string][] = [];
  if (data.bankAccount) rows.push([say(data, { cs: 'Číslo účtu', en: 'Bank account' }), escapeHtml(data.bankAccount)]);
  rows.push(
    [say(data, { cs: 'Variabilní symbol', en: 'Variable symbol' }), escapeHtml(data.variableSymbol)],
    [say(data, { cs: 'Částka', en: 'Amount' }), both((l) => formatPrice(data.totalPrice, l))],
  );
  if (data.paymentDueDate) {
    rows.push([say(data, { cs: 'Uhradit do', en: 'Pay by' }), both((l) => formatDate(data.paymentDueDate!, l))]);
  }
  return facts(data, say(data, { cs: 'Platební údaje', en: 'Payment details' }), rows);
}

/** The payment QR code: the stored image when there is one, otherwise attached to the e-mail. */
async function paymentQr(data: EmailData): Promise<{ html: string; attachments: NonNullable<EmailResponse['attachments']> }> {
  const attachments: NonNullable<EmailResponse['attachments']> = [];
  let src = data.qrCodeUrl;
  if (!src && data.bankAccount && data.totalPrice > 0 && data.variableSymbol) {
    const qr = await generateQrCodeBuffer(data.bankAccount, data.totalPrice, data.variableSymbol);
    if (qr) {
      attachments.push({ filename: `qr-platba-${data.variableSymbol}.png`, content: qr.buffer, content_id: 'qr-payment-code' });
      src = 'cid:qr-payment-code';
    }
  }
  if (!src) return { html: '', attachments };

  const c = colorsOf(data);
  const label = say(data, { cs: 'QR platba', en: 'QR payment' });
  const html = `
    <table role="presentation" cellpadding="0" cellspacing="0" style="margin: 0 0 24px;"><tr>
      <td style="padding: 12px; border: 1px solid ${c['stone-200']}; border-radius: 6px; background-color: #ffffff; text-align: center;">
        <img src="${src}" alt="${label}" width="200" height="200" style="display: block; border: 0;" />
        <span style="display: block; margin-top: 8px; font-size: 14px; font-weight: 700; color: ${c['stone-900']};">${label}</span>
      </td>
    </tr></table>`;
  return { html, attachments };
}

interface Content {
  subject: Texts;
  title: Texts;
  body: (lang: EmailLang) => string;
  /** Tables and buttons under the text, once for both languages. */
  after?: string;
  attachments?: EmailResponse['attachments'];
}

/** The look shared by all e-mails: header in the colours of the website, content, contact footer. */
function render(data: EmailData, content: Content): EmailResponse {
  const c = colorsOf(data);
  const scheme = (data.scheme ?? findScheme(DEFAULT_SCHEME)).id;
  const langs = langsOf(data);
  const link = `color: ${c.brand}; text-decoration: underline;`;

  const sections = langs.map((lang, i) => `
    <div lang="${lang}"${i > 0 ? ` style="margin-top: 12px; padding-top: 28px; border-top: 1px solid ${c['stone-200']};"` : ''}>
      <h1 style="margin: 0 0 20px; font-size: 26px; line-height: 1.2; font-weight: 700; color: ${c['stone-900']};">${content.title[lang]}</h1>
      ${content.body(lang)}
    </div>`).join('');

  const tracking = data.openToken ? `
    <p style="margin: 16px 0 0; font-size: 13px;">
      ${say(data, {
        cs: 'S vaším souhlasem zjišťujeme, zda jste tento e-mail otevřeli.',
        en: 'With your consent, we check whether you have opened this e-mail.',
      })}
      <a href="${data.baseUrl}/${data.lang ?? 'cs'}/email-tracking/${data.openToken}" style="${link}">${say(data, { cs: 'Odvolat souhlas', en: 'Withdraw consent' })}</a>
    </p>
    <img src="${data.baseUrl}/api/email-open/${data.openToken}" width="1" height="1" alt="" style="display: block; border: 0;" />` : '';

  const html = `<!DOCTYPE html>
<html lang="${langs[0]}">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta name="color-scheme" content="light">
  <title>Vila Hedvika</title>
  <style>
    @media only screen and (max-width: 600px) {
      .page { padding: 0 !important; }
      .card { border-radius: 0 !important; }
      .pad { padding-left: 20px !important; padding-right: 20px !important; }
    }
  </style>
</head>
<body style="margin: 0; padding: 0; background-color: ${c['stone-100']};">
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color: ${c['stone-100']};">
    <tr><td class="page" align="center" style="padding: 32px 16px;">
      <table role="presentation" class="card" width="100%" cellpadding="0" cellspacing="0" style="max-width: 600px; background-color: #ffffff; border-radius: 6px; overflow: hidden; font-family: ${FONT}; font-size: 16px; line-height: 1.6; color: ${c['stone-700']};">
        <tr><td class="pad" style="padding: 24px 40px; background-color: ${c.surface};">
          <a href="${data.baseUrl}/${data.lang ?? 'cs'}"><img src="${data.baseUrl}/email/logo-${scheme}.png" alt="Vila Hedvika" width="148" height="56" style="display: block; border: 0; color: ${c['on-surface']}; font-size: 22px; font-weight: 700;" /></a>
        </td></tr>
        <tr><td class="pad" style="padding: 36px 40px 16px;">
          ${sections}
          ${content.after ?? ''}
        </td></tr>
        <tr><td class="pad" style="padding: 24px 40px 32px; border-top: 1px solid ${c['stone-200']}; font-size: 15px; color: ${c['stone-600']};">
          <p style="margin: 0 0 4px; font-weight: 700; color: ${c['stone-900']};">Vila Hedvika, Nové Hrady</p>
          <p style="margin: 0;">
            ${phoneLink(data)}<br>
            <a href="mailto:info@vila-hedvika.net" style="${link}">info@vila-hedvika.net</a><br>
            <a href="${data.baseUrl}" style="${link}">${data.baseUrl.replace(/^https?:\/\//, '')}</a>
          </p>${tracking}
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  return { subject: say(data, content.subject), html, attachments: content.attachments };
}

/** Notices for the owners, always in Czech and without anything meant for the guest. */
const forAdmin = (data: EmailData): EmailData => ({ ...data, lang: 'cs', openToken: undefined });

function adminNotice(source: EmailData, subject: string, title: string, intro: string): EmailResponse {
  const data = forAdmin(source);
  const c = colorsOf(data);
  const email = escapeHtml(data.email);
  const rows: [string, string][] = [
    ['Jméno', escapeHtml(`${data.firstName} ${data.lastName}`)],
    ['E-mail', `<a href="mailto:${email}" style="color: ${c.brand};">${email}</a>`],
    ['Telefon', escapeHtml(data.phone)],
    ['Termín', `${formatDate(data.dateFrom, 'cs')} – ${formatDate(data.dateTo, 'cs')}`],
  ];
  if (data.guests != null) rows.push(['Počet osob', String(data.guests)]);
  rows.push(['Cena', formatPrice(data.totalPrice, 'cs')], ['Variabilní symbol', escapeHtml(data.variableSymbol)]);

  return render(data, {
    subject: { cs: `${subject}: ${data.firstName} ${data.lastName}`, en: '' },
    title: { cs: title, en: '' },
    body: () => paragraph(intro),
    after: facts(data, 'Rezervace', rows) + button(data, `${data.baseUrl}/cs/admin/reservations`, 'Otevřít administraci'),
  });
}

export async function generateQrCodeBuffer(bankAccount: string, amount: number, variableSymbol: string) {
  try {
    const [localPart, bankCode] = bankAccount.split('/');
    const [prefix, number] = localPart.includes('-') ? localPart.split('-') : ['', localPart];
    
    const paddedPrefix = prefix.padStart(6, '0');
    const paddedNumber = number.padStart(10, '0');
    const fullAccountNumber = `${paddedPrefix}${paddedNumber}`;
    
    const countryCode = 'CZ';
    const bbin = `${bankCode}${fullAccountNumber}`;
    const forChecksum = `${bbin}123500`;
    
    const checksum = 98n - (BigInt(forChecksum) % 97n);
    const iban = `${countryCode}${checksum.toString().padStart(2, '0')}${bbin}`;

    // Official SPD string format per https://qr-platba.cz/pro-vyvojare/specifikace-formatu/
    // Keys like X-VS are mandatory for Czech bank apps to recognize the variable symbol.
    // The string must end with an asterisk.
    const formattedAmount = amount.toFixed(2);
    // RN (Recipient Name) is recommended. We use uppercase to stay in efficient Alphanumeric mode.
    const spdString = `SPD*1.0*ACC:${iban}*AM:${formattedAmount}*CC:CZK*RN:VILA HEDVIKA*X-VS:${variableSymbol}*`;

    // Auto version (0) and Medium error correction (M) for cleanest possible image
    const qr = qrcode(0, 'M');
    qr.addData(spdString);
    qr.make();

    // Size 6 modules with margin 4 (standard for mobile readability)
    const dataUrl = qr.createDataURL(6, 4);
    const base64Data = dataUrl.split(',')[1];
    const buffer = Buffer.from(base64Data, 'base64');

    return { buffer, spdString, iban };
  } catch (e) {
    console.error('QR Code generation error:', e);
    return null;
  }
}

/** Fills in the template from the administration. The template itself may contain HTML. */
function processTemplate(template: string, data: EmailData, lang: EmailLang) {
  const values: Record<string, string> = {
    firstName: data.firstName,
    lastName: data.lastName,
    dateFrom: formatDate(data.dateFrom, lang),
    dateTo: formatDate(data.dateTo, lang),
    price: formatPrice(data.totalPrice, lang),
    guests: data.guests != null ? String(data.guests) : '',
    variableSymbol: data.variableSymbol,
    bankAccount: data.bankAccount || '',
    paymentDueDate: data.paymentDueDate ? formatDate(data.paymentDueDate, lang) : '',
  };
  return template
    .replace(/{{(\w+)}}/g, (placeholder, key) => (key in values ? escapeHtml(values[key]) : placeholder))
    .replace(/\r?\n/g, '<br>');
}

const DEFAULT_BOOKING_TEXT: Texts = {
  cs: `Dobrý den, děkujeme za Vaši rezervaci v termínu {{dateFrom}} – {{dateTo}}.

Prosíme o úhradu nejpozději do {{paymentDueDate}}. Pokud platba nebude do tohoto data připsána na náš účet, rezervace bude automaticky zrušena.`,
  en: `Hello, thank you for your reservation for the dates {{dateFrom}} – {{dateTo}}.

Please pay no later than {{paymentDueDate}}. If the payment is not credited to our account by this date, the reservation will be automatically cancelled.`,
};

export async function getBookingEmail(data: EmailData, isUpdate = false): Promise<EmailResponse> {
  const template: Texts = {
    cs: data.templateCs || DEFAULT_BOOKING_TEXT.cs,
    en: data.templateEn || DEFAULT_BOOKING_TEXT.en,
  };
  const qr = await paymentQr(data);

  return render(data, {
    subject: isUpdate
      ? { cs: 'Změna rezervace ve Vile Hedvika', en: 'Your reservation at Vila Hedvika has changed' }
      : { cs: 'Potvrzení rezervace ve Vile Hedvika', en: 'Your reservation at Vila Hedvika' },
    title: isUpdate
      ? { cs: 'Vaše rezervace se změnila', en: 'Your reservation has changed' }
      : { cs: 'Rezervaci jsme přijali', en: 'We have received your reservation' },
    body: (lang) => paragraph(processTemplate(template[lang], data, lang)),
    after: stayFacts(data) + paymentFacts(data) + qr.html,
    attachments: qr.attachments,
  });
}

export async function getBookingAdminEmail(data: EmailData): Promise<EmailResponse> {
  return adminNotice(data, 'Nová rezervace', 'Nová rezervace', 'Na webu přibyla nová rezervace. Čeká na zaplacení.');
}

export async function getCancelEmail(data: EmailData): Promise<EmailResponse> {
  return render(data, {
    subject: { cs: 'Zrušení rezervace ve Vile Hedvika', en: 'Your reservation at Vila Hedvika is cancelled' },
    title: { cs: 'Rezervace je zrušená', en: 'Your reservation is cancelled' },
    body: (lang) => lang === 'cs'
      ? paragraph(`Dobrý den, Vaše rezervace ve Vile Hedvika v termínu ${stay(data, lang)} byla zrušena.`)
        + paragraph('Doufáme, že se u nás ubytujete jindy.')
      : paragraph(`Hello, your reservation at Vila Hedvika for the dates ${stay(data, lang)} has been cancelled.`)
        + paragraph('We hope to welcome you another time.'),
  });
}

export async function getCancelAdminEmail(data: EmailData): Promise<EmailResponse> {
  return adminNotice(data, 'Zrušení rezervace', 'Host zrušil rezervaci', 'Termín je znovu volný.');
}

export async function getPaidEmail(data: EmailData): Promise<EmailResponse> {
  const c = colorsOf(data);
  // Written by the owner in the administration, may contain HTML.
  const info = (title: string, text?: string) => text ? `
    <div style="margin: 8px 0 24px; padding: 20px 24px; border-radius: 6px; background-color: ${c.tint}; color: ${c['stone-900']};">
      <p style="margin: 0 0 8px; font-size: 18px; font-weight: 700;">${title}</p>
      <p style="margin: 0;">${text.replace(/\r?\n/g, '<br>')}</p>
    </div>` : '';

  return render(data, {
    subject: { cs: 'Platbu jsme přijali: Vila Hedvika', en: 'Payment received: Vila Hedvika' },
    title: { cs: 'Platbu jsme přijali', en: 'We have received your payment' },
    body: (lang) => lang === 'cs'
      ? paragraph(`Dobrý den,`)
        + paragraph(`přijali jsme platbu za Vaši rezervaci v termínu ${stay(data, lang)}. Rezervace je potvrzená a těšíme se na Vás.`)
        + info('Informace k pobytu', data.paidInfoCs)
      : paragraph(`Hello,`)
        + paragraph(`we have received the payment for your reservation for the dates ${stay(data, lang)}. Your reservation is confirmed and we look forward to seeing you.`)
        + info('Information for your stay', data.paidInfoEn),
  });
}

export async function getPaidAdminEmail(data: EmailData): Promise<EmailResponse> {
  return adminNotice(data, 'Platba přijata', 'Rezervace je zaplacená', 'Host dostal potvrzení platby s informacemi k pobytu.');
}

export async function getPaymentReminderEmail(data: EmailData): Promise<EmailResponse> {
  const qr = await paymentQr(data);
  const due = (lang: EmailLang) => `<strong>${data.paymentDueDate ? formatDate(data.paymentDueDate, lang) : ''}</strong>`;
  return render(data, {
    subject: { cs: 'Připomínka platby: Vila Hedvika', en: 'Payment reminder: Vila Hedvika' },
    title: { cs: 'Čekáme na Vaši platbu', en: 'We are waiting for your payment' },
    body: (lang) => lang === 'cs'
      ? paragraph(`Dobrý den,`)
        + paragraph(`zatím jsme neobdrželi platbu za Vaši rezervaci ve Vile Hedvika v termínu ${stay(data, lang)}.`)
        + paragraph(`Prosíme o úhradu nejpozději do ${due(lang)}. Pokud platba nebude do tohoto data připsána na náš účet, rezervace bude automaticky zrušena.`)
        + paragraph(`Pokud jste platbu už odeslali, berte prosím tento e-mail jako bezpředmětný. S dotazy nám zavolejte na ${phoneLink(data)}.`)
      : paragraph(`Hello,`)
        + paragraph(`we have not yet received the payment for your reservation at Vila Hedvika for the dates ${stay(data, lang)}.`)
        + paragraph(`Please pay no later than ${due(lang)}. If the payment is not credited to our account by this date, the reservation will be automatically cancelled.`)
        + paragraph(`If you have already sent the payment, please disregard this e-mail. If you have any questions, call us at ${phoneLink(data)}.`),
    after: paymentFacts(data) + qr.html,
    attachments: qr.attachments,
  });
}

export async function getAutoCancelEmail(data: EmailData): Promise<EmailResponse> {
  const due = (lang: EmailLang) => `<strong>${data.paymentDueDate ? formatDate(data.paymentDueDate, lang) : ''}</strong>`;
  return render(data, {
    subject: { cs: 'Rezervace zrušena, platba nedorazila: Vila Hedvika', en: 'Reservation cancelled, payment not received: Vila Hedvika' },
    title: { cs: 'Rezervace je zrušená', en: 'Your reservation is cancelled' },
    body: (lang) => lang === 'cs'
      ? paragraph(`Dobrý den,`)
        + paragraph(`Vaše rezervace ve Vile Hedvika v termínu ${stay(data, lang)} byla automaticky zrušena, protože jsme do ${due(lang)} neobdrželi platbu.`)
        + paragraph(`Pokud máte o pobyt stále zájem, vytvořte si prosím na webu novou rezervaci, nebo nám zavolejte na ${phoneLink(data)}.`)
      : paragraph(`Hello,`)
        + paragraph(`your reservation at Vila Hedvika for the dates ${stay(data, lang)} has been automatically cancelled because we did not receive the payment by ${due(lang)}.`)
        + paragraph(`If you are still interested in the stay, please create a new reservation on our website or call us at ${phoneLink(data)}.`),
    after: button(data, `${data.baseUrl}/${data.lang ?? 'cs'}#booking`, say(data, { cs: 'Vybrat termín', en: 'Choose dates' })),
  });
}

export async function getAutoCancelAdminEmail(data: EmailData): Promise<EmailResponse> {
  const due = data.paymentDueDate ? formatDate(data.paymentDueDate, 'cs') : '';
  return adminNotice(data, 'Automatické zrušení rezervace', 'Rezervace automaticky zrušena', `Platba nebyla připsána do ${due}. Termín je znovu volný.`);
}

export async function getThankYouEmail(data: EmailData): Promise<EmailResponse> {
  // Direct "write a review" links (open the review form straight away), not a search
  // panel. Google uses the Place ID; Mapy.cz/Firmy.cz uses the owner's profile.
  const google = 'https://search.google.com/local/writereview?placeid=ChIJU7TWIxOVDUcRxoClJg7byT0';
  const mapy = 'https://www.firmy.cz/detail/14041187-vila-hedvika-nove-hrady.html';
  return render(data, {
    subject: { cs: 'Děkujeme za Vaši návštěvu: Vila Hedvika', en: 'Thank you for your visit: Vila Hedvika' },
    title: { cs: 'Děkujeme za návštěvu', en: 'Thank you for your visit' },
    body: (lang) => lang === 'cs'
      ? paragraph(`Dobrý den,`)
        + paragraph('děkujeme, že jste si pro svůj pobyt vybrali Vilu Hedvika. Doufáme, že jste si čas u nás užili a odvezli si krásné vzpomínky.')
        + paragraph('Budeme velmi rádi, když nám napíšete krátkou recenzi na Google nebo Mapy.cz. Pomůže nám to zlepšovat se a ostatním s výběrem.')
      : paragraph(`Hello,`)
        + paragraph('thank you for choosing Vila Hedvika for your stay. We hope you enjoyed your time with us and made some wonderful memories.')
        + paragraph('We would be very grateful if you could write a short review on Google or Mapy.cz. It helps us keep improving and helps others choose.'),
    after: button(data, google, say(data, { cs: 'Recenze na Google', en: 'Review on Google' }))
      + button(data, mapy, say(data, { cs: 'Recenze na Mapy.cz', en: 'Review on Mapy.cz' })),
  });
}
