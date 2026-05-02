-- Migration to add payments table for Fio Bank integration
CREATE TABLE IF NOT EXISTS payments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  fio_id TEXT NOT NULL UNIQUE,
  amount REAL NOT NULL,
  currency TEXT NOT NULL,
  variable_symbol TEXT,
  date TEXT NOT NULL,
  sender_account TEXT,
  sender_bank TEXT,
  sender_name TEXT,
  reservation_id INTEGER REFERENCES reservations(id),
  created_at TEXT NOT NULL
);
