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
