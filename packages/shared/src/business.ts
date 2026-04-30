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
  value: z.string(),
}));

export type SettingsInput = z.infer<typeof settingsSchema>;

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
