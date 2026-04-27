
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

const footer = (baseUrl: string) => `
  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 14px;">
    <img src="${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 40px; margin-bottom: 10px;" />
    <p style="margin: 0;"><strong>Vila Hedvika</strong></p>
    <p style="margin: 0;">Nové Hrady, Česká republika</p>
    <p style="margin: 0;"><a href="${baseUrl}" style="color: #03335a; text-decoration: none;">www.vila-hedvika.cz</a></p>
  </div>
`;

function generateQrCodeUrl(bankAccount: string, amount: number, variableSymbol: string) {
  // Format bank account for SPAYD: remove slash and add IBAN format or just use the czech format if the API supports it
  // Paylibo API uses: acc={account}/{bank}&am={amount}&cc=CZK&vs={vs}
  const [account, bank] = bankAccount.split('/');
  return `https://api.paylibo.com/paylibo/generator/czech/image?acc=${account}%2F${bank}&am=${amount}&cc=CZK&vs=${variableSymbol}&size=250`;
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

export function getBilingualEmailHtml(data: EmailData) {
  const { baseUrl, bankAccount, totalPrice, variableSymbol, templateCs, templateEn } = data;
  
  const defaultCs = `Dobrý den, děkujeme za Vaši rezervaci v termínu {{dateFrom}} - {{dateTo}}.`;
  const defaultEn = `Hello, thank you for your reservation for the dates {{dateFrom}} - {{dateTo}}.`;

  const processedCs = processTemplate(templateCs || defaultCs, data);
  const processedEn = processTemplate(templateEn || defaultEn, data);

  let qrCodeHtml = '';
  if (bankAccount && totalPrice > 0 && variableSymbol) {
    const qrUrl = generateQrCodeUrl(bankAccount, totalPrice, variableSymbol);
    qrCodeHtml = `
      <div style="margin: 30px 0; text-align: center; background-color: #f9f9f9; padding: 20px; border-radius: 8px;">
        <h3 style="color: #03335a; margin-top: 0;">QR platba / QR Payment</h3>
        <img src="${qrUrl}" alt="QR platba" style="max-width: 200px; height: auto;" />
        <p style="font-size: 12px; color: #666; margin-top: 10px;">
          Číslo účtu: ${bankAccount}<br>
          Variabilní symbol: ${variableSymbol}<br>
          Částka: ${totalPrice.toLocaleString('cs-CZ')} Kč
        </p>
      </div>
    `;
  }

  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="padding: 20px 0;">
        <img src="${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 60px;" />
      </div>
      
      <div style="margin-bottom: 40px;">
        ${processedCs}
      </div>

      <div style="border-top: 1px dashed #ccc; margin: 20px 0; padding-top: 10px; color: #888; font-size: 12px; text-align: center;">
        --- English text below ---
      </div>

      <div style="margin-bottom: 20px; color: #555;">
        ${processedEn}
      </div>

      ${qrCodeHtml}
      
      ${footer(baseUrl)}
    </div>
  `;
}

// Keep older functions for backward compatibility if needed, but updated to use footer correctly
export function getClientEmailHtml(data: EmailData) {
  return getBilingualEmailHtml(data);
}

export function getAdminEmailHtml(data: EmailData) {
  const { firstName, lastName, email, phone, dateFrom, dateTo, totalPrice, variableSymbol, baseUrl } = data;
  
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <h2 style="color: #03335a;">Nová rezervace na webu</h2>
      <p>V systému byla vytvořena nová rezervace.</p>
      
      <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #03335a;">Detaily hosta:</h3>
        <p style="margin: 5px 0;"><strong>Jméno:</strong> ${firstName} ${lastName}</p>
        <p style="margin: 5px 0;"><strong>Email:</strong> ${email}</p>
        <p style="margin: 5px 0;"><strong>Telefon:</strong> ${phone}</p>
        
        <h3 style="margin-top: 20px; color: #03335a;">Detaily ubytování:</h3>
        <p style="margin: 5px 0;"><strong>Termín:</strong> ${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
        <p style="margin: 5px 0;"><strong>Cena:</strong> ${totalPrice.toLocaleString('cs-CZ')} Kč</p>
        <p style="margin: 5px 0;"><strong>Variabilní symbol:</strong> ${variableSymbol}</p>
      </div>
      
      <p style="margin-top: 20px;">
        <a href="${baseUrl}/cs/admin" style="background-color: #03335a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">Přejít do administrace</a>
      </p>
      
      ${footer(baseUrl)}
    </div>
  `;
}

export function getCancelEmailHtml(data: EmailData, isAdmin: boolean = false) {
  const { firstName, lastName, dateFrom, dateTo, baseUrl } = data;
  const title = isAdmin ? 'Rezervace byla zrušena' : 'Vaše rezervace byla zrušena';
  const intro = isAdmin 
    ? `Host <strong>${firstName} ${lastName}</strong> zrušil svou rezervaci.`
    : `Dobrý den, Vaše rezervace ve Vile Hedvika byla úspěšně zrušena.`;

  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="padding: 20px 0;">
        <img src="${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 60px;" />
      </div>
      
      <h2 style="color: #03335a;">${title}</h2>
      <p>${intro}</p>
      
      <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #03335a;">Detaily zrušené rezervace:</h3>
        <p style="margin: 5px 0;"><strong>Termín:</strong> ${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
      </div>
      
      <p>Doufáme, že se u nás ubytujete jindy!</p>
      
      ${footer(baseUrl)}
    </div>
  `;
}

export function getPaidEmailHtml(data: EmailData) {
  const { firstName, dateFrom, dateTo, baseUrl } = data;

  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="padding: 20px 0;">
        <img src="${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 60px;" />
      </div>
      
      <h2 style="color: #03335a;">Platba přijata</h2>
      <p>Dobrý den, pane/paní ${firstName},</p>
      <p>s radostí Vám oznamujeme, že jsme přijali platbu za Vaši rezervaci ve Vile Hedvika.</p>
      
      <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #03335a;">Potvrzený termín:</h3>
        <p style="margin: 5px 0;"><strong>${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong></p>
      </div>
      
      <p>Vaše rezervace je nyní plně potvrzena. Těšíme se na Vás!</p>
      
      ${footer(baseUrl)}
    </div>
  `;
}
