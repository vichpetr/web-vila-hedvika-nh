-- Number of people staying, required in the booking form from now on.
-- Existing reservations keep NULL — the count was never collected for them.
ALTER TABLE reservations ADD COLUMN guests INTEGER;
