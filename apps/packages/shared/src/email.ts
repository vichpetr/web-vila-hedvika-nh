import qrcode from 'qrcode-generator';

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
}

/** Default owner's phone; the live value is admin-managed (settings key contact_phone). */
export const CONTACT_PHONE = '+420 733 571 927';

const phoneLink = (phone: string, style: string) =>
  `<a href="tel:${phone.replace(/\s/g, '')}" style="${style}">${phone}</a>`;

const colors = {
  primary: '#03335a',
  stone900: '#1c1917',
  stone600: '#57534e',
  stone100: '#f5f5f4',
  white: '#ffffff'
};

const footer = (data: EmailData) => `
  <div style="margin-top: 48px; padding-top: 32px; border-top: 1px solid #e5e5e0; color: ${colors.stone600}; font-size: 14px; text-align: center;">
    <div style="margin-bottom: 16px;">
      <img src="${data.baseUrl}/logo-email.png" alt="Vila Hedvika" style="height: 50px; width: auto;" />
    </div>
    <p style="margin: 0; font-weight: 600; color: ${colors.stone900};">Vila Hedvika</p>
    <p style="margin: 4px 0;">Nové Hrady, Česká republika</p>
    <p style="margin: 12px 0;">
      <a href="${data.baseUrl}" style="color: ${colors.primary}; text-decoration: none; font-weight: 500;">${data.baseUrl.replace(/^https?:\/\//, '')}</a>
      <span style="margin: 0 8px; color: #d1d5db;">|</span>
      <a href="mailto:info@vila-hedvika.net" style="color: ${colors.primary}; text-decoration: none; font-weight: 500;">info@vila-hedvika.net</a>
      <span style="margin: 0 8px; color: #d1d5db;">|</span>
      ${phoneLink(data.contactPhone || CONTACT_PHONE, `color: ${colors.primary}; text-decoration: none; font-weight: 500;`)}
    </p>
  </div>
`;

function getLayoutHtml(data: EmailData, contentCs: string, contentEn: string, extraSection: string = '') {
  return `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Vila Hedvika</title>
      <style>
        @media only screen and (max-width: 600px) {
          .mobile-only { display: block !important; max-height: none !important; overflow: visible !important; padding: 12px 0 !important; border-bottom: 1px solid #f3f4f6 !important; }
          .column { width: 100% !important; max-width: none !important; padding: 0 !important; border: none !important; }
          .column-en { margin-top: 32px !important; }
        }
      </style>
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: ${colors.stone900};">
      <div style="max-width: 800px; margin: 0 auto; padding: 20px;">
        <div style="background-color: ${colors.white}; border-radius: 24px; padding: 40px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1); border: 1px solid #e5e5e0;">
          
          <div style="text-align: center; margin-bottom: 24px;">
            <img src="${data.baseUrl}/logo-email.png" alt="Vila Hedvika" style="height: 50px; width: auto;" />
          </div>

          <div class="mobile-only" style="display: none; max-height: 0px; overflow: hidden; color: #9ca3af; font-size: 11px; text-align: center; text-transform: uppercase; letter-spacing: 0.1em;">
            English version below / Anglická verze níže
          </div>
          
          <div class="column" style="display: inline-block; width: 100%; max-width: 340px; vertical-align: top; margin-top: 32px;">
            <div style="padding-right: 20px;">
              <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
                ${contentCs}
              </div>
            </div>
          </div>

          <div class="column column-en" style="display: inline-block; width: 100%; max-width: 340px; vertical-align: top; margin-top: 32px;">
            <div style="padding-left: 20px; border-left: 1px solid #f3f4f6;">
              <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
                ${contentEn}
              </div>
            </div>
          </div>

          <div style="clear: both;"></div>

          ${extraSection}
          
          ${footer(data)}
        </div>
      </div>
    </body>
    </html>
  `;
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

function processTemplate(template: string, data: EmailData) {
  return template
    .replace(/{{firstName}}/g, data.firstName)
    .replace(/{{lastName}}/g, data.lastName)
    .replace(/{{dateFrom}}/g, new Date(data.dateFrom).toLocaleDateString('cs-CZ'))
    .replace(/{{dateTo}}/g, new Date(data.dateTo).toLocaleDateString('cs-CZ'))
    .replace(/{{price}}/g, data.totalPrice.toLocaleString('cs-CZ') + ' Kč')
    .replace(/{{guests}}/g, data.guests != null ? String(data.guests) : '')
    .replace(/{{variableSymbol}}/g, data.variableSymbol)
    .replace(/{{bankAccount}}/g, data.bankAccount || '')
    .replace(/{{paymentDueDate}}/g, data.paymentDueDate ? new Date(data.paymentDueDate).toLocaleDateString('cs-CZ') : '')
    .replace(/\n/g, '<br>');
}

export interface EmailResponse {
  html: string;
  attachments?: any[];
  debugSpd?: string;
  iban?: string;
}

export async function getBilingualEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { bankAccount, totalPrice, variableSymbol, templateCs, templateEn, qrCodeUrl } = data;
  
  const defaultCs = `Dobrý den, děkujeme za Vaši rezervaci v termínu {{dateFrom}} - {{dateTo}}.

Prosíme o úhradu nejpozději do {{paymentDueDate}}. Pokud platba nebude do tohoto data připsána na náš účet, rezervace bude automaticky zrušena.`;
  const defaultEn = `Hello, thank you for your reservation for the dates {{dateFrom}} - {{dateTo}}.

Please pay no later than {{paymentDueDate}}. If the payment is not credited to our account by this date, the reservation will be automatically cancelled.`;

  const processedCs = processTemplate(templateCs || defaultCs, data);
  const processedEn = processTemplate(templateEn || defaultEn, data);

  const attachments = [];
  let qrImgSection = '';
  let debugSpd = '';

  if (qrCodeUrl) {
    qrImgSection = `
      <div style="margin-top: 32px; padding-top: 32px; border-top: 1px solid #f3f4f6; text-align: center;">
        <div style="background: white; display: inline-block; padding: 16px; border-radius: 16px; border: 1px solid #e5e7eb; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);">
          <img src="${qrCodeUrl}" alt="QR platba" style="width: 200px; height: 200px; display: block;" />
          <div style="margin-top: 12px; font-weight: bold; color: ${colors.primary}; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em;">QR platba</div>
        </div>
        <div style="margin-top: 16px; font-size: 14px; color: ${colors.stone900}; line-height: 1.5;">
          <p style="margin: 0; font-size: 12px; color: ${colors.stone600}; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Platební údaje / Payment details</p>
          <p style="margin: 0;">Číslo účtu / Bank account: <strong>${bankAccount}</strong></p>
          <p style="margin: 2px 0;">Variabilní symbol / Variable symbol: <strong>${variableSymbol}</strong></p>
          <p style="margin: 2px 0;">Částka / Amount: <strong>${totalPrice.toLocaleString('cs-CZ')} Kč</strong></p>
        </div>
      </div>
    `;
  } else if (bankAccount && totalPrice > 0 && variableSymbol) {
    const qrResult = await generateQrCodeBuffer(bankAccount, totalPrice, variableSymbol);
    if (qrResult) {
      const { buffer, spdString } = qrResult;
      debugSpd = spdString;
      const contentId = 'qr-payment-code';
      attachments.push({
        filename: `qr-platba-${variableSymbol}.png`,
        content: buffer,
        content_id: contentId,
      });
      qrImgSection = `
        <div style="margin-top: 32px; padding-top: 32px; border-top: 1px solid #f3f4f6; text-align: center;">
          <div style="background: white; display: inline-block; padding: 16px; border-radius: 16px; border: 1px solid #e5e7eb; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);">
            <img src="cid:${contentId}" alt="QR platba" style="width: 200px; height: 200px; display: block;" />
            <div style="margin-top: 12px; font-weight: bold; color: ${colors.primary}; font-size: 14px; text-transform: uppercase; letter-spacing: 0.05em;">QR platba</div>
          </div>          <div style="margin-top: 16px; font-size: 14px; color: ${colors.stone900}; line-height: 1.5;">
            <p style="margin: 0; font-size: 12px; color: ${colors.stone600}; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Platební údaje / Payment details</p>
            <p style="margin: 0;">Číslo účtu / Bank account: <strong>${bankAccount}</strong></p>
            <p style="margin: 2px 0;">Variabilní symbol / Variable symbol: <strong>${variableSymbol}</strong></p>
            <p style="margin: 2px 0;">Částka / Amount: <strong>${totalPrice.toLocaleString('cs-CZ')} Kč</strong></p>
          </div>
        </div>
      `;
    }
  }

  const html = getLayoutHtml(data, processedCs, processedEn, qrImgSection);
  return { html, attachments, debugSpd };
}

export async function getAdminEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName, lastName, email, phone, guests, dateFrom, dateTo, totalPrice, variableSymbol, baseUrl } = data;
  
  const html = `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
    </head>
    <body style="margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; background-color: #f9fafb; color: ${colors.stone900};">
      <div style="max-width: 600px; margin: 0 auto; padding: 40px 20px;">
        <div style="background-color: ${colors.white}; border-radius: 24px; padding: 48px; box-shadow: 0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06); border: 1px solid #e5e5e0;">
          <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 24px; letter-spacing: -0.025em;">Nová rezervace na webu</h2>
          <p style="color: ${colors.stone600}; font-size: 16px;">V systému byla vytvořena nová rezervace.</p>
          
          <div style="background-color: ${colors.stone100}; padding: 24px; border-radius: 16px; margin: 32px 0;">
            <h3 style="margin-top: 0; color: ${colors.primary}; font-size: 18px;">Detaily hosta</h3>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Jméno:</strong> ${firstName} ${lastName}</p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Email:</strong> <a href="mailto:${email}" style="color: ${colors.primary};">${email}</a></p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Telefon:</strong> ${phone}</p>
            
            <h3 style="margin-top: 24px; color: ${colors.primary}; font-size: 18px;">Detaily ubytování</h3>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Termín:</strong> ${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
            ${guests != null ? `<p style="margin: 8px 0; font-size: 14px;"><strong>Počet osob:</strong> ${guests}</p>` : ''}
            <p style="margin: 8px 0; font-size: 14px;"><strong>Cena:</strong> ${totalPrice.toLocaleString('cs-CZ')} Kč</p>
            <p style="margin: 8px 0; font-size: 14px;"><strong>Variabilní symbol:</strong> ${variableSymbol}</p>
          </div>
          
          <div style="text-align: center; margin-top: 32px;">
            <a href="${baseUrl}/cs/admin" style="display: inline-block; background-color: ${colors.primary}; color: white; padding: 14px 32px; text-decoration: none; border-radius: 12px; font-weight: 600; font-size: 16px; transition: background-color 0.2s;">Přejít do administrace</a>
          </div>
          
          ${footer(data)}
        </div>
      </div>
    </body>
    </html>
  `;
  return { html };
}

export async function getCancelEmailHtml(data: EmailData, isAdmin: boolean = false): Promise<EmailResponse> {
  const { firstName, lastName, dateFrom, dateTo } = data;
  const title = isAdmin ? 'Rezervace byla zrušena' : 'Vaše rezervace byla zrušena';
  const titleEn = isAdmin ? 'Reservation was cancelled' : 'Your reservation was cancelled';
  
  const introCs = isAdmin 
    ? `Host <strong>${firstName} ${lastName}</strong> zrušil svou rezervaci.`
    : `Dobrý den, Vaše rezervace ve Vile Hedvika v termínu <strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong> byla úspěšně zrušena.`;

  const introEn = isAdmin
    ? `Guest <strong>${firstName} ${lastName}</strong> has cancelled their reservation.`
    : `Hello, your reservation at Vila Hedvika for the dates <strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong> has been successfully cancelled.`;

  const contentCs = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">${title}</h2>
    <p style="color: ${colors.stone600}; font-size: 15px; text-align: center;">${introCs}</p>
    <p style="text-align: center; color: ${colors.stone600}; margin-top: 24px;">Doufáme, že se u nás ubytujete jindy!</p>
  `;

  const contentEn = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">${titleEn}</h2>
    <p style="color: ${colors.stone600}; font-size: 15px; text-align: center;">${introEn}</p>
    <p style="text-align: center; color: ${colors.stone600}; margin-top: 24px;">We hope to welcome you another time!</p>
  `;

  const html = getLayoutHtml(data, contentCs, contentEn);
  return { html };
}

export async function getPaidEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName, dateFrom, dateTo, paidInfoCs, paidInfoEn } = data;

  const infoBox = (title: string, text: string) => `
    <div style="margin-top: 24px; background-color: ${colors.stone100}; border-radius: 12px; padding: 16px;">
      <p style="margin: 0 0 8px; font-size: 12px; color: ${colors.stone600}; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">${title}</p>
      <p style="margin: 0; font-size: 15px; color: ${colors.stone900};">${text.replace(/\n/g, '<br>')}</p>
    </div>
  `;

  const contentCs = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">Platba přijata</h2>
    <p style="color: ${colors.stone600}; font-size: 15px; text-align: center;">Dobrý den, ${firstName},</p>
    <p style="color: ${colors.stone600}; font-size: 15px; text-align: center;">s radostí Vám oznamujeme, že jsme přijali platbu za Vaši rezervaci v termínu <strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong>.</p>
    <p style="text-align: center; color: ${colors.stone600}; margin-top: 24px;">Vaše rezervace je nyní plně potvrzena. Těšíme se na Vás!</p>
    ${paidInfoCs ? infoBox('Informace k pobytu', paidInfoCs) : ''}
  `;

  const contentEn = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">Payment received</h2>
    <p style="color: ${colors.stone600}; font-size: 15px; text-align: center;">Hello ${firstName},</p>
    <p style="color: ${colors.stone600}; font-size: 15px; text-align: center;">we are happy to inform you that we have received the payment for your reservation for the dates <strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong>.</p>
    <p style="text-align: center; color: ${colors.stone600}; margin-top: 24px;">Your reservation is now fully confirmed. We look forward to seeing you!</p>
    ${paidInfoEn ? infoBox('Stay information', paidInfoEn) : ''}
  `;

  const html = getLayoutHtml(data, contentCs, contentEn);
  return { html };
}

export async function getPaymentReminderEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName, dateFrom, dateTo, totalPrice, variableSymbol, bankAccount, paymentDueDate } = data;
  const dueDateStr = paymentDueDate ? new Date(paymentDueDate).toLocaleDateString('cs-CZ') : '';
  const contactPhone = data.contactPhone || CONTACT_PHONE;

  const paymentDetails = (labelTitle: string, labels: { account: string; vs: string; amount: string }) => `
    <div style="margin-top: 24px; background-color: ${colors.stone100}; border-radius: 12px; padding: 16px; font-size: 14px; color: ${colors.stone900};">
      <p style="margin: 0 0 8px; font-size: 12px; color: ${colors.stone600}; text-transform: uppercase; letter-spacing: 0.05em; font-weight: 600;">${labelTitle}</p>
      ${bankAccount ? `<p style="margin: 2px 0;">${labels.account}: <strong>${bankAccount}</strong></p>` : ''}
      <p style="margin: 2px 0;">${labels.vs}: <strong>${variableSymbol}</strong></p>
      <p style="margin: 2px 0;">${labels.amount}: <strong>${totalPrice.toLocaleString('cs-CZ')} Kč</strong></p>
    </div>
  `;

  const contentCs = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">Připomínka platby</h2>
    <p style="color: ${colors.stone600}; font-size: 15px;">Dobrý den, ${firstName},</p>
    <p style="color: ${colors.stone600}; font-size: 15px;">zatím jsme neobdrželi platbu za Vaši rezervaci ve Vile Hedvika v termínu <strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong>.</p>
    <p style="color: ${colors.stone600}; font-size: 15px;">Prosíme o úhradu nejpozději do <strong>${dueDateStr}</strong>. Pokud do tohoto data nebude platba připsána na náš účet, rezervace bude automaticky zrušena.</p>
    ${paymentDetails('Platební údaje', { account: 'Číslo účtu', vs: 'Variabilní symbol', amount: 'Částka' })}
    <p style="color: ${colors.stone600}; font-size: 14px; margin-top: 24px;">Pokud jste platbu již odeslali, považujte prosím tento e-mail za bezpředmětný. V případě dotazů nás kontaktujte na ${phoneLink(contactPhone, `color: ${colors.primary};`)}.</p>
  `;

  const contentEn = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">Payment reminder</h2>
    <p style="color: ${colors.stone600}; font-size: 15px;">Hello ${firstName},</p>
    <p style="color: ${colors.stone600}; font-size: 15px;">we have not yet received the payment for your reservation at Vila Hedvika for the dates <strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong>.</p>
    <p style="color: ${colors.stone600}; font-size: 15px;">Please pay no later than <strong>${dueDateStr}</strong>. If the payment is not credited to our account by this date, the reservation will be automatically cancelled.</p>
    ${paymentDetails('Payment details', { account: 'Bank account', vs: 'Variable symbol', amount: 'Amount' })}
    <p style="color: ${colors.stone600}; font-size: 14px; margin-top: 24px;">If you have already sent the payment, please disregard this email. If you have any questions, call us at ${phoneLink(contactPhone, `color: ${colors.primary};`)}.</p>
  `;

  const html = getLayoutHtml(data, contentCs, contentEn);
  return { html };
}

export async function getAutoCancelEmailHtml(data: EmailData, isAdmin: boolean = false): Promise<EmailResponse> {
  const { firstName, lastName, dateFrom, dateTo, variableSymbol, paymentDueDate } = data;
  const dueDateStr = paymentDueDate ? new Date(paymentDueDate).toLocaleDateString('cs-CZ') : '';
  const contactPhone = data.contactPhone || CONTACT_PHONE;
  const termStr = `${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}`;

  const introCs = isAdmin
    ? `Rezervace hosta <strong>${firstName} ${lastName}</strong> (${termStr}, VS ${variableSymbol}) byla automaticky zrušena, protože platba nebyla připsána do ${dueDateStr}.`
    : `Dobrý den, ${firstName},<br><br>Vaše rezervace ve Vile Hedvika v termínu <strong>${termStr}</strong> byla automaticky zrušena, protože jsme do <strong>${dueDateStr}</strong> neobdrželi platbu.`;

  const introEn = isAdmin
    ? `The reservation of <strong>${firstName} ${lastName}</strong> (${termStr}, VS ${variableSymbol}) was automatically cancelled because the payment was not received by ${dueDateStr}.`
    : `Hello ${firstName},<br><br>your reservation at Vila Hedvika for the dates <strong>${termStr}</strong> has been automatically cancelled because we did not receive the payment by <strong>${dueDateStr}</strong>.`;

  const contentCs = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">${isAdmin ? 'Rezervace automaticky zrušena' : 'Rezervace byla zrušena'}</h2>
    <p style="color: ${colors.stone600}; font-size: 15px;">${introCs}</p>
    ${isAdmin ? '' : `<p style="color: ${colors.stone600}; font-size: 15px; margin-top: 24px;">Pokud máte o pobyt stále zájem, vytvořte si prosím novou rezervaci na našem webu, nebo nám zavolejte na ${phoneLink(contactPhone, `color: ${colors.primary};`)}.</p>`}
  `;

  const contentEn = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">${isAdmin ? 'Reservation cancelled automatically' : 'Your reservation was cancelled'}</h2>
    <p style="color: ${colors.stone600}; font-size: 15px;">${introEn}</p>
    ${isAdmin ? '' : `<p style="color: ${colors.stone600}; font-size: 15px; margin-top: 24px;">If you are still interested in the stay, please create a new reservation on our website or call us at ${phoneLink(contactPhone, `color: ${colors.primary};`)}.</p>`}
  `;

  const html = getLayoutHtml(data, contentCs, contentEn);
  return { html };
}

export async function getThankYouEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName } = data;
  // Direct "write a review" links (open the review form straight away), not a search
  // panel. Google uses the Place ID; Mapy.cz/Firmy.cz uses the owner's profile.
  const googleReviewLink = 'https://search.google.com/local/writereview?placeid=ChIJU7TWIxOVDUcRxoClJg7byT0';
  const mapyReviewLink = 'https://www.firmy.cz/detail/13481366-vila-hedvika-nove-hrady.html';

  const buttonStyle = `display: inline-block; background-color: ${colors.primary}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;`;

  const contentCs = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">Děkujeme za návštěvu</h2>
    <p style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
      Dobrý den, ${firstName},<br><br>
      děkujeme, že jste si pro svůj pobyt vybrali Vilu Hedvika. Doufáme, že jste si čas u nás užili a odvezli si krásné vzpomínky.<br><br>
      Budeme velmi rádi, pokud nám napíšete krátkou recenzi na Google nebo Mapy.cz. Pomůže nám to neustále se zlepšovat a ostatním s výběrem.
    </p>
    <div style="margin-top: 32px; text-align: center;">
      <a href="${googleReviewLink}" style="${buttonStyle} margin: 0 6px 12px;">Recenze na Google</a>
      <a href="${mapyReviewLink}" style="${buttonStyle} margin: 0 6px 12px;">Recenze na Mapy.cz</a>
    </div>
  `;

  const contentEn = `
    <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 20px; text-align: center;">Thank you for your visit</h2>
    <p style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
      Hello ${firstName},<br><br>
      thank you for choosing Vila Hedvika for your stay. We hope you enjoyed your time with us and made some wonderful memories.<br><br>
      We would be very grateful if you could write a short review on Google or Mapy.cz. It helps us keep improving and helps others choose.
    </p>
    <div style="margin-top: 32px; text-align: center;">
      <a href="${googleReviewLink}" style="${buttonStyle} margin: 0 6px 12px;">Review on Google</a>
      <a href="${mapyReviewLink}" style="${buttonStyle} margin: 0 6px 12px;">Review on Mapy.cz</a>
    </div>
  `;

  const html = getLayoutHtml(data, contentCs, contentEn);
  return { html };
}

export async function getClientEmailHtml(data: EmailData): Promise<EmailResponse> {
  return await getBilingualEmailHtml(data);
}
