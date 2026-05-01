import qrcode from 'qrcode-generator';

export interface EmailData {
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  dateFrom: string;
  dateTo: string;
  totalPrice: number;
  variableSymbol: string;
  baseUrl: string;
  bankAccount?: string;
  templateCs?: string;
  templateEn?: string;
}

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
    </p>
  </div>
`;

async function generateQrCodeBuffer(bankAccount: string, amount: number, variableSymbol: string) {
  try {
    // 1. Convert to IBAN for better compatibility
    const [localPart, bankCode] = bankAccount.split('/');
    const [prefix, number] = localPart.includes('-') ? localPart.split('-') : ['', localPart];
    
    // Pad prefix (6 digits) and number (10 digits) with zeros
    const paddedPrefix = prefix.padStart(6, '0');
    const paddedNumber = number.padStart(10, '0');
    const fullAccountNumber = `${paddedPrefix}${paddedNumber}`;
    
    // Czech Republic IBAN calculation
    // CZ + 2 checksum digits + 4 digits bank code + 6 digits prefix + 10 digits number
    const countryCode = 'CZ';
    const bbin = `${bankCode}${fullAccountNumber}`;
    
    // Numeric representation for checksum calculation: bankCode + prefix + number + C (12) + Z (35) + 00
    // (A=10, B=11, C=12... Z=35) -> CZ is 1235
    const forChecksum = `${bbin}123500`;
    
    // BigInt needed for large number modulo
    const checksum = 98n - (BigInt(forChecksum) % 97n);
    const iban = `${countryCode}${checksum.toString().padStart(2, '0')}${bbin}`;

    // SPD format: SPD*1.0*ACC:{IBAN}*AM:{amount}*CC:CZK*VS:{vs}
    const spdString = `SPD*1.0*ACC:${iban}*AM:${amount.toFixed(2)}*CC:CZK*VS:${variableSymbol}*MSG:Vila Hedvika`;
    console.log('Generating QR Code for SPD string:', spdString);
    
    // Generate QR Code using qrcode-generator (pure JS, no Node/canvas dependencies)
    const qr = qrcode(0, 'M');
    qr.addData(spdString);
    qr.make();
    
    // createDataURL returns a string like "data:image/gif;base64,..."
    const dataUrl = qr.createDataURL(10, 4);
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
    .replace(/{{variableSymbol}}/g, data.variableSymbol)
    .replace(/{{bankAccount}}/g, data.bankAccount || '')
    .replace(/\n/g, '<br>');
}

export interface EmailResponse {
  html: string;
  attachments?: any[];
  debugSpd?: string;
  iban?: string;
}

export async function getBilingualEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { bankAccount, totalPrice, variableSymbol, templateCs, templateEn } = data;
  
  const defaultCs = `Dobrý den, děkujeme za Vaši rezervaci v termínu {{dateFrom}} - {{dateTo}}.`;
  const defaultEn = `Hello, thank you for your reservation for the dates {{dateFrom}} - {{dateTo}}.`;

  const processedCs = processTemplate(templateCs || defaultCs, data);
  const processedEn = processTemplate(templateEn || defaultEn, data);

  const attachments = [];
  let qrImgSection = '';
  let debugSpd = '';
  let iban = '';

  if (bankAccount && totalPrice > 0 && variableSymbol) {
    const qrResult = await generateQrCodeBuffer(bankAccount, totalPrice, variableSymbol);
    if (qrResult) {
      const { buffer, spdString, iban: generatedIban } = qrResult;
      debugSpd = spdString;
      iban = generatedIban || '';
      const contentId = 'qr-payment-code';
      attachments.push({
        filename: `qr-platba-${variableSymbol}.png`,
        content: buffer,
        content_id: contentId,
      });
      qrImgSection = `
        <div style="margin-top: 32px; padding-top: 32px; border-top: 1px solid #f3f4f6; text-align: center;">
          <div style="background: white; display: inline-block; padding: 12px; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.05);">
            <img src="cid:${contentId}" alt="QR platba" style="width: 180px; height: 180px; display: block;" />
          </div>
          <div style="margin-top: 16px; font-size: 14px; color: ${colors.stone900}; line-height: 1.5;">
            <p style="margin: 0; font-size: 12px; color: ${colors.stone600}; text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 4px;">Platební údaje / Payment details</p>
            <p style="margin: 0;">Číslo účtu / Bank account: <strong>${bankAccount}</strong></p>
            <p style="margin: 2px 0;">Variabilní symbol / Variable symbol: <strong>${variableSymbol}</strong></p>
            <p style="margin: 2px 0;">Částka / Amount: <strong>${totalPrice.toLocaleString('cs-CZ')} Kč</strong></p>
          </div>
        </div>
      `;
    }
  }

  const html = `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Vila Hedvika</title>
      <style>
        @media only screen and (max-width: 600px) {
          .mobile-only {
            display: block !important;
            max-height: none !important;
            overflow: visible !important;
            padding: 12px 0 !important;
            border-bottom: 1px solid #f3f4f6 !important;
          }
          .column {
            width: 100% !important;
            max-width: none !important;
            padding: 0 !important;
            border: none !important;
          }
          .column-en {
            margin-top: 32px !important;
          }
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
          
          <!--[if mso]>
          <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
          <tr>
          <td style="width: 50%; vertical-align: top;">
          <![endif]-->
          <div class="column" style="display: inline-block; width: 100%; max-width: 340px; vertical-align: top; margin-top: 32px;">
            <div style="padding-right: 20px;">
              <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
                ${processedCs}
              </div>
            </div>
          </div>
          <!--[if mso]>
          </td>
          <td style="width: 50%; vertical-align: top;">
          <![endif]-->
          <div class="column column-en" style="display: inline-block; width: 100%; max-width: 340px; vertical-align: top; margin-top: 32px;">
            <div style="padding-left: 20px; border-left: 1px solid #f3f4f6;">
              <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
                ${processedEn}
              </div>
            </div>
          </div>
          <!--[if mso]>
          </td>
          </tr>
          </table>
          <![endif]-->

          <div style="clear: both;"></div>

          ${qrImgSection}
          
          ${footer(data)}
        </div>
      </div>
    </body>
    </html>
  `;

  return { html, attachments, debugSpd };
}

export async function getAdminEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName, lastName, email, phone, dateFrom, dateTo, totalPrice, variableSymbol, baseUrl } = data;
  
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
  const intro = isAdmin 
    ? `Host <strong>${firstName} ${lastName}</strong> zrušil svou rezervaci.`
    : `Dobrý den, Vaše rezervace ve Vile Hedvika byla úspěšně zrušena.`;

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
          <div style="text-align: center; margin-bottom: 40px;">
            <img src="${data.baseUrl}/logo-email.png" alt="Vila Hedvika" style="height: 60px; width: auto;" />
          </div>
          
          <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 24px; letter-spacing: -0.025em; text-align: center;">${title}</h2>
          <p style="color: ${colors.stone600}; font-size: 16px; text-align: center;">${intro}</p>
          
          <div style="background-color: #fee2e2; padding: 24px; border-radius: 16px; margin: 32px 0; text-align: center;">
            <p style="margin: 0; font-size: 14px; color: #991b1b;"><strong>Termín:</strong> ${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
          </div>
          
          <p style="text-align: center; color: ${colors.stone600}; margin-top: 32px;">Doufáme, že se u nás ubytujete jindy!</p>
          
          ${footer(data)}
        </div>
      </div>
    </body>
    </html>
  `;
  return { html };
}

export async function getPaidEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName, dateFrom, dateTo } = data;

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
          <div style="text-align: center; margin-bottom: 40px;">
            <img src="${data.baseUrl}/logo-email.png" alt="Vila Hedvika" style="height: 60px; width: auto;" />
          </div>
          
          <h2 style="color: ${colors.primary}; margin-top: 0; font-size: 24px; letter-spacing: -0.025em; text-align: center;">Platba přijata</h2>
          <p style="color: ${colors.stone600}; font-size: 16px; text-align: center;">Dobrý den, pane/paní ${firstName},</p>
          <p style="color: ${colors.stone600}; font-size: 16px; text-align: center;">s radostí Vám oznamujeme, že jsme přijali platbu za Vaši rezervaci.</p>
          
          <div style="background-color: #f0fdf4; padding: 24px; border-radius: 16px; margin: 32px 0; text-align: center; border: 1px solid #bbf7d0;">
            <p style="margin: 0; font-size: 16px; color: #166534;">Potvrzený termín:</p>
            <p style="margin: 8px 0 0 0; font-size: 20px; font-weight: 700; color: #166534;">${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
          </div>
          
          <p style="text-align: center; color: ${colors.stone600}; margin-top: 32px;">Vaše rezervace je nyní plně potvrzena. Těšíme se na Vás!</p>
          
          ${footer(data)}
        </div>
      </div>
    </body>
    </html>
  `;
  return { html };
}

export async function getThankYouEmailHtml(data: EmailData): Promise<EmailResponse> {
  const { firstName } = data;
  const reviewLink = 'https://share.google/bjR0jPC7AdqFIlqdO';

  const processedCs = `
    Dobrý den, ${firstName},<br><br>
    děkujeme, že jste si pro svůj pobyt vybrali Vilu Hedvika. Doufáme, že jste si čas u nás užili a odvezli si krásné vzpomínky.<br><br>
    Budeme velmi rádi, pokud se o svou zkušenost podělíte s ostatními a napíšete nám krátkou recenzi na Google. Pomůže nám to neustále se zlepšovat.<br><br>
    Přejeme Vám krásný den a doufáme, že se u nás v budoucnu znovu ubytujete.
  `;

  const processedEn = `
    Hello ${firstName},<br><br>
    thank you for choosing Vila Hedvika for your stay. We hope you enjoyed your time with us and made some wonderful memories.<br><br>
    We would be very grateful if you could share your experience with others and write a short review on Google. It helps us to keep improving.<br><br>
    We wish you a wonderful day and hope to welcome you back in the future.
  `;

  const html = `
    <!DOCTYPE html>
    <html lang="cs">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Vila Hedvika</title>
      <style>
        @media only screen and (max-width: 600px) {
          .mobile-only { display: block !important; max-height: none !important; overflow: visible !important; padding: 12px 0 !important; border-bottom: 1px solid #f3f4f6 !important; }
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
          
          <div style="display: inline-block; width: 100%; max-width: 340px; vertical-align: top; margin-top: 32px; margin-bottom: 32px;">
            <div style="padding-right: 20px;">
              <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
                ${processedCs}
              </div>
              <div style="margin-top: 32px;">
                <a href="${reviewLink}" style="display: inline-block; background-color: ${colors.primary}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">Napsat recenzi na Google</a>
              </div>
            </div>
          </div>

          <div style="display: inline-block; width: 100%; max-width: 340px; vertical-align: top; margin-top: 32px;">
            <div style="padding-left: 20px; border-left: 1px solid #f3f4f6;">
              <div style="font-size: 15px; line-height: 1.6; color: ${colors.stone900};">
                ${processedEn}
              </div>
              <div style="margin-top: 32px;">
                <a href="${reviewLink}" style="display: inline-block; background-color: ${colors.primary}; color: white; padding: 12px 24px; text-decoration: none; border-radius: 10px; font-weight: 600; font-size: 14px;">Write a review on Google</a>
              </div>
            </div>
          </div>

          <div style="clear: both;"></div>
          
          ${footer(data)}
        </div>
      </div>
    </body>
    </html>
  `;

  return { html };
}

// Ensure the older function also returns the new bilingual version
export async function getClientEmailHtml(data: EmailData): Promise<EmailResponse> {
  return await getBilingualEmailHtml(data);
}
