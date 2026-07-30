-- Percentage surcharge added to a one-night stay to cover the fixed overhead
-- (cleaning, laundry, handover) that longer stays amortise. Admin-managed.
INSERT OR IGNORE INTO settings (key, value) VALUES ('single_night_surcharge_pct', '50');
