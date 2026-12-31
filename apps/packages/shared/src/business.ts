import { z } from 'zod';

// Bez toho si zod zkouší v prohlížeči zavolat Function(""), což CSP bez 'unsafe-eval' hlásí
// jako porušení. Musí být před prvním schématem.
z.config({ jitless: true });

/** Beds in the house (1 bedroom + shared living room). The booking form offers 1..MAX_GUESTS. */
export const MAX_GUESTS = 6;

export const bookingSchema = z.object({
  firstName: z.string().min(1, 'Jméno je povinné.'),
  lastName: z.string().min(1, 'Příjmení je povinné.'),
  email: z.string().email('Neplatný email.'),
  phone: z.string().regex(/^(\+420|\+421)?\s?[1-9][0-9]{2}\s?[0-9]{3}\s?[0-9]{3}$/, 'Neplatný telefon.'),
  // Number of people staying. The <select> submits a string, hence coerce.
  guests: z.coerce.number({ error: 'Zadejte počet osob.' })
    .int('Počet osob musí být celé číslo.')
    .min(1, 'Zadejte počet osob.')
    .max(MAX_GUESTS, `Kapacita objektu je ${MAX_GUESTS} osob.`),
  dateFrom: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  dateTo: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)),
  // One-time bypass link issued by an admin for short-notice bookings.
  bookingToken: z.string().optional(),
  // Cloudflare Turnstile response; verified server-side when the secret is configured.
  turnstileToken: z.string().optional(),
  // Language of the website the guest booked in; e-mails follow it.
  lang: z.enum(['cs', 'en']).optional(),
  // Consent to tracking whether the guest opens our e-mails.
  openTrackingConsent: z.boolean().optional(),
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

/** Default surcharge (%) added to a one-night stay to cover the fixed overhead
 *  (cleaning, laundry, handover) that a longer stay amortises over more nights.
 *  Admin-managed via the single_night_surcharge_pct setting. */
export const DEFAULT_SINGLE_NIGHT_SURCHARGE_PCT = 50;

export function parsePercentSetting(raw: string | undefined | null, fallback: number): number {
  const parsed = raw != null && raw !== '' ? parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

/** Surcharge amount (Kč) for a one-night stay; 0 for longer stays. */
export function singleNightSurcharge(nights: number, pricePerNight: number, surchargePct: number): number {
  if (nights === 1 && surchargePct > 0) {
    return Math.round(pricePerNight * (surchargePct / 100));
  }
  return 0;
}

export function calculatePrice(
  dateFrom: string,
  dateTo: string,
  pricePerNight: number,
  singleNightSurchargePct = 0,
): number {
  const from = new Date(dateFrom);
  const to = new Date(dateTo);
  const nights = Math.ceil(Math.abs(to.getTime() - from.getTime()) / (1000 * 60 * 60 * 24));
  return nights * pricePerNight + singleNightSurcharge(nights, pricePerNight, singleNightSurchargePct);
}

/** Defaults for the reservation-lifecycle settings; the live values are admin-managed
 *  in the settings table (booking_min_days_before_arrival, payment_due_days_before_arrival). */
export const DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL = 5;
export const DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL = 10;
/** The payment reminder goes out this many days before the auto-cancel date. */
export const PAYMENT_REMINDER_DAYS_BEFORE_CANCEL = 2;

/** YYYY-MM-DD in UTC. All reservation dates are stored date-only, so comparisons stay in UTC. */
export function toDateOnly(d: Date): string {
  return d.toISOString().split('T')[0];
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr.split('T')[0]}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return toDateOnly(d);
}

/** Whole days from `fromStr` to `toStr` (negative when `toStr` is in the past). */
export function daysBetween(fromStr: string, toStr: string): number {
  const from = new Date(`${fromStr.split('T')[0]}T00:00:00Z`).getTime();
  const to = new Date(`${toStr.split('T')[0]}T00:00:00Z`).getTime();
  return Math.round((to - from) / 86400000);
}

/** The date by which the reservation must be paid, else it is auto-cancelled. */
export function getPaymentDeadline(dateFrom: string, dueDaysBeforeArrival: number): string {
  return addDays(dateFrom, -dueDaysBeforeArrival);
}

/**
 * Earliest moment the post-stay thank-you email may be sent: 24 hours after the
 * end of the stay. Check-out is 10:00 Prague time on date_to; 09:00 UTC covers it
 * in both CET (exactly 10:00) and CEST (11:00, an hour of extra margin).
 */
export function thankYouEligibleFrom(dateTo: string): Date {
  const checkout = new Date(`${dateTo.split('T')[0]}T09:00:00Z`);
  return new Date(checkout.getTime() + 24 * 60 * 60 * 1000);
}

export function canSendThankYou(dateTo: string, now: Date = new Date()): boolean {
  return now.getTime() >= thankYouEligibleFrom(dateTo).getTime();
}

export function parseDaysSetting(raw: string | undefined | null, fallback: number): number {
  const parsed = raw ? parseInt(raw, 10) : NaN;
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : fallback;
}

export function generateVariableSymbol(): string {
  const now = new Date();
  // Format: YYMMDD + 4 random digits
  const datePart = now.toISOString().slice(2, 10).replace(/-/g, '');
  const randomPart = Math.floor(1000 + Math.random() * 9000);
  return `${datePart}${randomPart}`;
}
