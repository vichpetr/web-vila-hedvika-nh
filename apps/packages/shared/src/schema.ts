import { sqliteTable, text, integer } from 'drizzle-orm/sqlite-core';

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  googleId: text('google_id').unique(),
  email: text('email').notNull().unique(),
  name: text('name'),
  role: text('role').default('user').notNull(), // 'admin' or 'user'
  // Language of e-mails chosen in the profile; NULL = use the language of the reservation.
  lang: text('lang'),
});

export const sessions = sqliteTable('sessions', {
  id: text('id').primaryKey(),
  userId: text('user_id')
    .notNull()
    .references(() => users.id),
  expiresAt: integer('expires_at').notNull(),
});

export const reservations = sqliteTable('reservations', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  userId: text('user_id').references(() => users.id),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  dateFrom: text('date_from').notNull(),
  dateTo: text('date_to').notNull(),
  // Number of people staying. Nullable — reservations created before this field existed.
  guests: integer('guests'),
  status: text('status').default('reserved').notNull(), // 'reserved', 'paid', 'cancelled'
  price: integer('price'), // Store as cents or real
  variableSymbol: text('variable_symbol'),
  googleEventId: text('google_event_id'),
  thankYouSent: integer('thank_you_sent', { mode: 'boolean' }).default(false).notNull(),
  // 'web' | 'admin' | 'link' — how the reservation entered the system
  source: text('source').default('web').notNull(),
  // Reservations created after the payment deadline had already passed (short-notice
  // bookings via admin or a bypass link) are exempt from automatic cancellation.
  exemptFromAutoCancel: integer('exempt_from_auto_cancel', { mode: 'boolean' }).default(false).notNull(),
  paymentReminderSent: integer('payment_reminder_sent', { mode: 'boolean' }).default(false).notNull(),
  // Language the guest booked in. NULL = older reservation, e-mails go out bilingual.
  lang: text('lang'),
  // When the guest agreed to tracking whether they open our e-mails. NULL = no consent.
  openTrackingConsentAt: text('open_tracking_consent_at'),
  createdAt: text('created_at').notNull(),
});

export const settings = sqliteTable('settings', {
  key: text('key').primaryKey(),
  value: text('value').notNull(),
  encrypted: integer('encrypted', { mode: 'boolean' }).default(false).notNull(),
});

export const payments = sqliteTable('payments', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  fioId: text('fio_id').notNull().unique(), // column22
  amount: integer('amount').notNull(), // amount in base units (Kč)
  currency: text('currency').notNull(),
  variableSymbol: text('variable_symbol'),
  date: text('date').notNull(),
  senderAccount: text('sender_account'),
  senderBank: text('sender_bank'),
  senderName: text('sender_name'),
  reservationId: integer('reservation_id').references(() => reservations.id),
  createdAt: text('created_at').notNull(),
});

export const auditLogs = sqliteTable('audit_logs', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  type: text('type').notNull(), // 'email', 'fio_api', 'system'
  message: text('message').notNull(),
  details: text('details'), // JSON string for extra data
  createdAt: text('created_at').notNull(),
});

export const emailLog = sqliteTable('email_log', {
  id: integer('id').primaryKey({ autoIncrement: true }),
  createdAt: text('created_at').notNull(),
  kind: text('kind').notNull(),
  audience: text('audience').notNull(), // 'guest' | 'admin'
  recipient: text('recipient').notNull(),
  subject: text('subject').notNull(),
  lang: text('lang'), // NULL = bilingual
  reservationId: integer('reservation_id').references(() => reservations.id),
  status: text('status').notNull(), // 'sending' | 'sent' | 'delivered' | 'bounced' | 'failed'
  statusAt: text('status_at').notNull(),
  error: text('error'),
  messageId: text('message_id').notNull().unique(),
  openToken: text('open_token').unique(),
  openedAt: text('opened_at'),
});
