/** Audit záznamy se drží 30 dní, pak je týdenní úklid v cron workeru smaže. */
export const AUDIT_LOG_RETENTION_DAYS = 30;

export async function logAudit(
  db: any, 
  type: 'email' | 'fio_api' | 'system', 
  message: string, 
  details?: any
) {
  try {
    await db.prepare(
      "INSERT INTO audit_logs (type, message, details, created_at) VALUES (?, ?, ?, ?)"
    ).bind(
      type, 
      message, 
      details ? JSON.stringify(details) : null, 
      new Date().toISOString()
    ).run();
  } catch (e) {
    console.error('Audit Logging failed:', e);
  }
}

/**
 * Smaže audit záznamy starší než retenční lhůta a vrátí počet smazaných řádků.
 * `created_at` je ISO 8601 v UTC, takže textové porovnání odpovídá časovému.
 * Chyby se záměrně nepolykají — volající je zaloguje.
 */
export async function purgeAuditLogs(
  db: any,
  retentionDays: number = AUDIT_LOG_RETENTION_DAYS
): Promise<number> {
  const cutoff = new Date(Date.now() - retentionDays * 24 * 60 * 60 * 1000).toISOString();
  const result = await db.prepare(
    "DELETE FROM audit_logs WHERE created_at < ?"
  ).bind(cutoff).run();
  return result?.meta?.changes ?? 0;
}
