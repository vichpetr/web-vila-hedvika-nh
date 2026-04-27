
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
}

const footer = (baseUrl: string) => `
  <div style="margin-top: 40px; padding-top: 20px; border-top: 1px solid #eee; color: #666; font-size: 14px;">
    <img src="${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 40px; margin-bottom: 10px;" />
    <p style="margin: 0;"><strong>Vila Hedvika</strong></p>
    <p style="margin: 0;">Nové Hrady, Česká republika</p>
    <p style="margin: 0;"><a href="${baseUrl}" style="color: #03335a; text-decoration: none;">www.vila-hedvika.cz</a></p>
  </div>
`;

export function getClientEmailHtml(data: EmailData) {
  const { firstName, dateFrom, dateTo, totalPrice, variableSymbol, baseUrl } = data;
  
  return `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="padding: 20px 0;">
        <img src="${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 60px;" />
      </div>
      
      <h2 style="color: #03335a;">Potvrzení přijetí rezervace</h2>
      <p>Dobrý den, pane/paní ${firstName},</p>
      <p>děkujeme za Váš zájem o ubytování ve Vile Hedvika. Vaše rezervace byla úspěšně přijata do našeho systému a nyní čeká na zpracování.</p>
      
      <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #03335a;">Detaily rezervace:</h3>
        <table style="width: 100%; border-collapse: collapse;">
          <tr>
            <td style="padding: 5px 0; font-weight: bold;">Termín:</td>
            <td style="padding: 5px 0;">${new Date(dateFrom).toLocaleDateString('cs-CZ')} - ${new Date(dateTo).toLocaleDateString('cs-CZ')}</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; font-weight: bold;">Celková cena:</td>
            <td style="padding: 5px 0;">${totalPrice.toLocaleString('cs-CZ')} Kč</td>
          </tr>
          <tr>
            <td style="padding: 5px 0; font-weight: bold;">Variabilní symbol:</td>
            <td style="padding: 5px 0;">${variableSymbol}</td>
          </tr>
        </table>
      </div>
      
      <p>V nejbližší době Vás budeme kontaktovat s dalšími informacemi k platbě a nástupu na ubytování.</p>
      
      <p>Těšíme se na Vaši návštěvu!</p>
      
      \${footer(baseUrl)}
    </div>
  \`;
}

export function getPaidEmailHtml(data: EmailData) {
  const { firstName, dateFrom, dateTo, baseUrl } = data;

  return \`
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="padding: 20px 0;">
        <img src="\${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 60px;" />
      </div>
      
      <h2 style="color: #03335a;">Platba přijata</h2>
      <p>Dobrý den, pane/paní \${firstName},</p>
      <p>s radostí Vám oznamujeme, že jsme přijali platbu za Vaši rezervaci ve Vile Hedvika.</p>
      
      <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #03335a;">Potvrzený termín:</h3>
        <p style="margin: 5px 0;"><strong>\${new Date(dateFrom).toLocaleDateString('cs-CZ')} - \${new Date(dateTo).toLocaleDateString('cs-CZ')}</strong></p>
      </div>
      
      <p>Vaše rezervace je nyní plně potvrzena. Těšíme se na Vás!</p>
      
      \${footer(baseUrl)}
    </div>
  \`;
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
        <a href="\${baseUrl}/cs/admin" style="background-color: #03335a; color: white; padding: 10px 20px; text-decoration: none; border-radius: 5px; font-weight: bold;">Přejít do administrace</a>
      </p>
      
      \${footer(baseUrl)}
    </div>
  \`;
}

export function getCancelEmailHtml(data: EmailData, isAdmin: boolean = false) {
  const { firstName, lastName, dateFrom, dateTo, baseUrl } = data;
  const title = isAdmin ? 'Rezervace byla zrušena' : 'Vaše rezervace byla zrušena';
  const intro = isAdmin 
    ? \`Host <strong>\${firstName} \${lastName}</strong> zrušil svou rezervaci.\`
    : \`Dobrý den, Vaše rezervace ve Vile Hedvika byla úspěšně zrušena.\`;

  return \`
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
      <div style="padding: 20px 0;">
        <img src="\${baseUrl}/logo.svg" alt="Vila Hedvika" style="height: 60px;" />
      </div>
      
      <h2 style="color: #03335a;">\${title}</h2>
      <p>\${intro}</p>
      
      <div style="background-color: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
        <h3 style="margin-top: 0; color: #03335a;">Detaily zrušené rezervace:</h3>
        <p style="margin: 5px 0;"><strong>Termín:</strong> \${new Date(dateFrom).toLocaleDateString('cs-CZ')} - \${new Date(dateTo).toLocaleDateString('cs-CZ')}</p>
      </div>
      
      <p>Doufáme, že se u nás ubytujete jindy!</p>
      
      \${footer(baseUrl)}
    </div>
  \`;
}
