-- Language the guest used when booking ('cs' | 'en'); NULL on older reservations, which
-- keep getting bilingual e-mails.
ALTER TABLE reservations ADD COLUMN lang TEXT;
-- When the guest agreed to tracking whether they open our e-mails; NULL = no consent.
ALTER TABLE reservations ADD COLUMN open_tracking_consent_at TEXT;
-- Language chosen in the guest's profile; wins over the language of the reservation.
ALTER TABLE users ADD COLUMN lang TEXT;

-- One row per e-mail sent by the web or the cron worker.
CREATE TABLE IF NOT EXISTS email_log (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  kind TEXT NOT NULL,
  audience TEXT NOT NULL,
  recipient TEXT NOT NULL,
  subject TEXT NOT NULL,
  lang TEXT,
  reservation_id INTEGER REFERENCES reservations(id),
  status TEXT NOT NULL,
  status_at TEXT NOT NULL,
  error TEXT,
  message_id TEXT NOT NULL UNIQUE,
  open_token TEXT UNIQUE,
  opened_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_email_log_created_at ON email_log(created_at);
CREATE INDEX IF NOT EXISTS idx_email_log_reservation ON email_log(reservation_id);
