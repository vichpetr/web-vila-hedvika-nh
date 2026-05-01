import { z } from 'zod';

export const bookingSchema = z.object({
  firstName: z.string().min(1, 'Jméno je povinné.'),
  lastName: z.string().min(1, 'Příjmení je povinné.'),
  email: z.string().email('Neplatný email.'),
  phone: z.string().regex(/^(\+420|\+421)?\s?[1-9][0-9]{2}\s?[0-9]{3}\s?[0-9]{3}$/, 'Neplatný telefon.'),
  dateFrom: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  dateTo: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
});

export type BookingInput = z.infer<typeof bookingSchema>;

export const settingsSchema = z.array(z.object({
  key: z.string(),
  value: z.any(),
})).superRefine((data, ctx) => {
  const bankAccountObj = data.find(s => s.key === 'bank_account');
  const bankAccount = bankAccountObj?.value;
  
  if (bankAccount && typeof bankAccount === 'string' && bankAccount.trim() !== "") {
    if (!isValidCzechBankAccount(bankAccount)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Neplatné číslo bankovního účtu (chybný formát nebo kontrolní součet).',
        path: ['bank_account']
      });
    }
  }
});

export type SettingsInput = z.infer<typeof settingsSchema>;

export function isValidCzechBankAccount(account: string): boolean {
  if (!account) return false;
  
  const trimmed = account.trim();
  // Regex for ([prefix]-)number/bankCode
  const match = trimmed.match(/^(?:(\d{1,6})-)?(\d{2,10})\/(\d{4})$/);
  if (!match) return false;

  const [, prefix, number, bankCode] = match;

  const validateChecksum = (part: string) => {
    if (!part || part === '0') return true;
    const weights = [1, 2, 4, 8, 5, 10, 9, 7, 3, 6];
    const padded = part.padStart(10, '0');
    const reversed = padded.split('').reverse();
    let sum = 0;
    for (let i = 0; i < 10; i++) {
      sum += parseInt(reversed[i]) * weights[i];
    }
    return sum % 11 === 0;
  };

  if (prefix && !validateChecksum(prefix)) return false;
  if (!validateChecksum(number)) return false;

  return true;
}

export function calculatePrice(dateFrom: string, dateTo: string, pricePerNight: number): number {
  const from = new Date(dateFrom);
  const to = new Date(dateTo);
  const diffNights = Math.ceil(Math.abs(to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  return diffNights * pricePerNight;
}

export function generateVariableSymbol(): string {
  const now = new Date();
  // Format: YYMMDD + 4 random digits
  const datePart = now.toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `${datePart}${randomPart}`;
}
