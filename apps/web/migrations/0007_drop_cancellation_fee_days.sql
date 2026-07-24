-- The free-cancellation cutoff was merged into payment_due_days_before_arrival
-- (single "N days before arrival" threshold that also drives the payment lifecycle).
-- The standalone cancellation_fee_days setting is no longer read anywhere.
DELETE FROM settings WHERE key = 'cancellation_fee_days';
