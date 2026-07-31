-- Admin-configurable check-in / check-out times, shown in the booking calendar.
INSERT OR IGNORE INTO settings (key, value) VALUES ('checkin_time', '16:00');
INSERT OR IGNORE INTO settings (key, value) VALUES ('checkout_time', '10:00');
