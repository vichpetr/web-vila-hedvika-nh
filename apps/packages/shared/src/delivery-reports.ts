import type net from 'node:net';
import { MESSAGE_ID_DOMAIN, openSocket, type MailerEnv } from './mailer';

/**
 * Reads the reports that mail servers return to the sender's mailbox and updates `email_log`:
 * a message that could not be delivered becomes `bounced`, a confirmed one `delivered`.
 * The mailbox itself is only read, never changed.
 */

const LOOKBACK_DAYS = 3;
const MAX_MESSAGES = 100;
const MAX_MESSAGE_BYTES = 65_536;
const COMMAND_TIMEOUT_MS = 15_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export interface ReportsEnv extends MailerEnv {
  /** Defaults to the SMTP host with `smtp.` replaced by `imap.`. */
  IMAP_HOST?: string;
  IMAP_PORT?: string | number;
}

export interface DeliveryReport {
  status: 'delivered' | 'bounced';
  /** Our ids found in the report, normally one. */
  ids: string[];
  recipient: string | null;
  /** When the report was written. */
  date: Date;
  error: string | null;
}

const header = (text: string, name: string) =>
  text.match(new RegExp(`^${name}:[ \\t]*(.*(?:\\r?\\n[ \\t].*)*)`, 'im'))?.[1].replace(/\s+/g, ' ').trim() ?? null;

/** Null when the message is not a final delivery report (a reply, an auto-reply, a delay notice). */
export function parseDeliveryReport(raw: string): DeliveryReport | null {
  const headers = raw.split(/\r?\n\r?\n/, 1)[0];
  const isReport = /report-type="?delivery-status/i.test(headers)
    || /^from:.*(mailer-daemon|postmaster)/im.test(headers);
  if (!isReport) return null;

  const action = header(raw, 'Action')?.toLowerCase().split(/[\s;(]/)[0];
  const failedRecipient = header(raw, 'X-Failed-Recipients');
  let status: DeliveryReport['status'];
  if (action === 'failed' || (!action && failedRecipient)) status = 'bounced';
  // "relayed" = accepted by the recipient's server, which sends no reports of its own.
  else if (action === 'delivered' || action === 'relayed' || action === 'expanded') status = 'delivered';
  else return null;

  const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
  const ids = [
    ...raw.matchAll(new RegExp(`(${uuid})@${MESSAGE_ID_DOMAIN.replace('.', '\\.')}`, 'gi')),
    ...raw.matchAll(new RegExp(`^Original-Envelope-Id:\\s*(${uuid})`, 'gim')),
  ].map((m) => m[1].toLowerCase());
  const address = (header(raw, 'Original-Recipient') ?? header(raw, 'Final-Recipient'))?.split(';').pop() ?? failedRecipient;
  const date = new Date(header(headers, 'Date') ?? '');
  const code = header(raw, 'Diagnostic-Code') ?? header(raw, 'Status');
  return {
    status,
    ids: [...new Set(ids)],
    recipient: address?.trim().replace(/^<|>$/g, '').toLowerCase() || null,
    date: Number.isNaN(date.getTime()) ? new Date() : date,
    error: status === 'bounced' ? code?.slice(0, 500) ?? null : null,
  };
}

/** Just enough of IMAP to list and read messages. Text is kept as latin1, one character per byte. */
class ImapConnection {
  private buffer = '';
  private tag = 0;
  private wake: (() => void) | null = null;
  private error: Error | null = null;

  constructor(private socket: net.Socket) {
    socket.on('data', (chunk: Uint8Array) => {
      this.buffer += Buffer.from(chunk).toString('latin1');
      this.wake?.();
    });
    const stop = (e?: Error | null) => {
      this.error ??= e instanceof Error ? e : new Error('IMAP connection closed');
      this.wake?.();
    };
    socket.on('error', stop);
    socket.on('close', () => stop());
  }

  private async readUntil<T>(find: () => T | null): Promise<T> {
    const deadline = Date.now() + COMMAND_TIMEOUT_MS;
    for (;;) {
      const found = find();
      if (found !== null) return found;
      if (this.error) throw this.error;
      const left = deadline - Date.now();
      if (left <= 0) throw new Error('IMAP server did not answer in time');
      await new Promise<void>((resolve) => {
        const timer = setTimeout(resolve, left);
        this.wake = () => { clearTimeout(timer); resolve(); };
      });
      this.wake = null;
    }
  }

  greeting() {
    return this.readUntil(() => {
      const end = this.buffer.indexOf('\r\n');
      if (end < 0) return null;
      this.buffer = this.buffer.slice(end + 2);
      return true;
    });
  }

  /** Returns the untagged lines and the literals (message bodies) of the response. */
  async run(command: string): Promise<{ lines: string[]; literals: string[] }> {
    const tag = `A${++this.tag}`;
    this.socket.write(`${tag} ${command}\r\n`);
    const lines: string[] = [];
    const literals: string[] = [];
    const result = await this.readUntil(() => {
      for (;;) {
        const end = this.buffer.indexOf('\r\n');
        if (end < 0) return null;
        const line = this.buffer.slice(0, end);
        const size = line.match(/\{(\d+)\}$/);
        const next = end + 2 + (size ? Number(size[1]) : 0);
        if (this.buffer.length < next) return null;
        if (size) literals.push(this.buffer.slice(end + 2, next));
        this.buffer = this.buffer.slice(next);
        if (line.startsWith(`${tag} `)) return line.slice(tag.length + 1);
        lines.push(line);
      }
    });
    // The command is left out on purpose: LOGIN contains the password.
    if (!/^OK\b/i.test(result)) throw new Error(`IMAP server refused: ${result.slice(0, 200)}`);
    return { lines, literals };
  }

  close() {
    this.socket.destroy();
  }
}

const quote = (value: string) => `"${value.replace(/[\\"]/g, '\\$&')}"`;

async function readReports(env: ReportsEnv): Promise<DeliveryReport[]> {
  const host = env.IMAP_HOST || env.SMTP_HOST!.replace(/^smtp\./, 'imap.');
  const port = Number(env.IMAP_PORT) || 993;
  const isLocal = host === 'localhost' || host === '127.0.0.1';
  // Plain connection only to a local test server, the password must never leave unencrypted.
  const imap = new ImapConnection(await openSocket(host, port, !(isLocal && port !== 993)));
  try {
    await imap.greeting();
    await imap.run(`LOGIN ${quote(env.SMTP_USER!)} ${quote(env.SMTP_PASSWORD!)}`);
    await imap.run('EXAMINE INBOX');
    const since = new Date(Date.now() - LOOKBACK_DAYS * 24 * 60 * 60 * 1000);
    const { lines } = await imap.run(`UID SEARCH SINCE ${since.getUTCDate()}-${MONTHS[since.getUTCMonth()]}-${since.getUTCFullYear()}`);
    const uids = lines.filter((l) => /^\* SEARCH\b/i.test(l)).flatMap((l) => l.match(/\d+/g) ?? []).slice(-MAX_MESSAGES);
    if (uids.length === 0) return [];
    const reports: DeliveryReport[] = [];
    for (const uid of uids) {
      const { literals } = await imap.run(`UID FETCH ${uid} (BODY.PEEK[]<0.${MAX_MESSAGE_BYTES}>)`);
      const report = literals[0] ? parseDeliveryReport(literals[0]) : null;
      if (report) reports.push(report);
    }
    return reports;
  } finally {
    imap.close();
  }
}

/** Throws when the mailbox cannot be read. Returns how many records changed. */
export async function processDeliveryReports(env: ReportsEnv, db: any): Promise<number> {
  const since = new Date(Date.now() - (LOOKBACK_DAYS + 5) * 24 * 60 * 60 * 1000).toISOString();
  let updated = 0;
  for (const report of await readReports(env)) {
    let id: string | null = null;
    for (const candidate of report.ids) {
      if (await db.prepare('SELECT 1 AS found FROM email_log WHERE message_id = ?').bind(candidate).first()) id = candidate;
    }
    // Some servers return the report without our id. Only a failure is matched by address:
    // it holds for the address itself, so the last message sent to it before the report is taken.
    if (!id && report.ids.length === 0 && report.status === 'bounced' && report.recipient) {
      const row = await db.prepare(
        "SELECT message_id FROM email_log WHERE lower(recipient) = ? AND status IN ('sent', 'bounced') AND created_at BETWEEN ? AND ? ORDER BY created_at DESC LIMIT 1"
      ).bind(report.recipient, since, report.date.toISOString()).first();
      id = row?.message_id ?? null;
    }
    if (!id) continue;
    // A notice goes to several owners; one failed address must win over a delivered one.
    const from = report.status === 'bounced' ? "('sending', 'sent', 'delivered')" : "('sending', 'sent')";
    const error = report.error && report.recipient ? `${report.recipient}: ${report.error}` : report.error;
    const result = await db.prepare(
      `UPDATE email_log SET status = ?, status_at = ?, error = ? WHERE message_id = ? AND status IN ${from}`
    ).bind(report.status, new Date().toISOString(), error, id).run();
    updated += result?.meta?.changes ?? 0;
  }
  return updated;
}
