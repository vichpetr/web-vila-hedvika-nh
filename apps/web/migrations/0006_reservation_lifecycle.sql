-- Reservation lifecycle: web-booking cutoff, payment deadline with reminder and
-- automatic cancellation, and post-payment guest info.

ALTER TABLE reservations ADD COLUMN source TEXT NOT NULL DEFAULT 'web';
ALTER TABLE reservations ADD COLUMN exempt_from_auto_cancel INTEGER NOT NULL DEFAULT 0;
ALTER TABLE reservations ADD COLUMN payment_reminder_sent INTEGER NOT NULL DEFAULT 0;

-- Admin-managed lifecycle settings (days are counted before the arrival date).
INSERT OR IGNORE INTO settings (key, value) VALUES ('booking_min_days_before_arrival', '5');
INSERT OR IGNORE INTO settings (key, value) VALUES ('payment_due_days_before_arrival', '10');
INSERT OR IGNORE INTO settings (key, value) VALUES ('paid_email_info_cs', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('paid_email_info_en', '');
INSERT OR IGNORE INTO settings (key, value) VALUES ('contact_phone', '+420 733 571 927');

-- Reservations that already exist and whose payment deadline has passed must not be
-- swept by the first run of the auto-cancel cron: only new bookings opt into the rule.
UPDATE reservations
SET exempt_from_auto_cancel = 1
WHERE status = 'reserved'
  AND date(date_from, '-10 days') <= date('now');

-- Add the payment-deadline sentence to the confirmation e-mail templates, but only
-- when the admin still uses the originally seeded text (never overwrite custom copy).
UPDATE settings SET value = 'Dobrý den, {{firstName}},

děkujeme za Vaši rezervaci ve Vile Hedvika v termínu {{dateFrom}} - {{dateTo}}.
Vaše rezervace byla přijata a nyní čeká na zaplacení.

Platební údaje:
Částka: {{price}}
Číslo účtu: {{bankAccount}}
Variabilní symbol: {{variableSymbol}}

Prosíme o úhradu nejpozději do {{paymentDueDate}}. Pokud platba nebude do tohoto data připsána na náš účet, rezervace bude automaticky zrušena.

Těšíme se na Vás!
Tým Vila Hedvika'
WHERE key = 'email_template' AND value = 'Dobrý den, {{firstName}},

děkujeme za Vaši rezervaci ve Vile Hedvika v termínu {{dateFrom}} - {{dateTo}}.
Vaše rezervace byla přijata a nyní čeká na zaplacení.

Platební údaje:
Částka: {{price}}
Číslo účtu: {{bankAccount}}
Variabilní symbol: {{variableSymbol}}

Těšíme se na Vás!
Tým Vila Hedvika';

UPDATE settings SET value = 'Hello {{firstName}},

thank you for your reservation at Vila Hedvika for the dates {{dateFrom}} - {{dateTo}}.
Your reservation has been received and is now awaiting payment.

Payment details:
Amount: {{price}}
Bank account: {{bankAccount}}
Variable symbol: {{variableSymbol}}

Please pay no later than {{paymentDueDate}}. If the payment is not credited to our account by this date, the reservation will be automatically cancelled.

We look forward to seeing you!
Vila Hedvika Team'
WHERE key = 'email_template_en' AND value = 'Hello {{firstName}},

thank you for your reservation at Vila Hedvika for the dates {{dateFrom}} - {{dateTo}}.
Your reservation has been received and is now awaiting payment.

Payment details:
Amount: {{price}}
Bank account: {{bankAccount}}
Variable symbol: {{variableSymbol}}

We look forward to seeing you!
Vila Hedvika Team';
