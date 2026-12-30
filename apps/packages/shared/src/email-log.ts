export type EmailKind =
  | 'booking'
  | 'booking-updated'
  | 'paid'
  | 'payment-reminder'
  | 'auto-cancel'
  | 'cancel'
  | 'thank-you';

export type EmailAudience = 'guest' | 'admin';

/** Records of sent e-mails are kept for 12 months, as the accommodation terms promise. */
export const EMAIL_LOG_RETENTION_MONTHS = 12;

export async function purgeEmailLog(db: any): Promise<number> {
  const cutoff = new Date();
  cutoff.setUTCMonth(cutoff.getUTCMonth() - EMAIL_LOG_RETENTION_MONTHS);
  const result = await db.prepare('DELETE FROM email_log WHERE created_at < ?').bind(cutoff.toISOString()).run();
  return result?.meta?.changes ?? 0;
}

/** Records the first opening, unless the guest has withdrawn the consent since. */
export async function recordEmailOpen(db: any, token: string): Promise<void> {
  await db.prepare(
    `UPDATE email_log SET opened_at = ?
     WHERE open_token = ? AND opened_at IS NULL
       AND reservation_id IN (SELECT id FROM reservations WHERE open_tracking_consent_at IS NOT NULL)`
  ).bind(new Date().toISOString(), token).run();
}

/** Withdraws the consent for the reservation the e-mail belongs to and forgets what was recorded. False for an unknown token. */
export async function withdrawOpenTracking(db: any, token: string): Promise<boolean> {
  const row = await db.prepare('SELECT reservation_id FROM email_log WHERE open_token = ?').bind(token).first();
  if (!row?.reservation_id) return false;
  await db.batch([
    db.prepare('UPDATE reservations SET open_tracking_consent_at = NULL WHERE id = ?').bind(row.reservation_id),
    db.prepare('UPDATE email_log SET opened_at = NULL WHERE reservation_id = ?').bind(row.reservation_id),
  ]);
  return true;
}
