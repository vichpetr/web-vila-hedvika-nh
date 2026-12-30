import net from 'node:net';
import tls from 'node:tls';
import { createTransport } from 'nodemailer';
import { logAudit } from './audit';

const FROM_NAME = 'Vila Hedvika';
const REPLY_TO = 'info@vila-hedvika.net';
const CONNECT_TIMEOUT_MS = 10_000;

export interface MailerEnv {
  SMTP_HOST?: string;
  SMTP_PORT?: string | number;
  SMTP_USER?: string;
  SMTP_PASSWORD?: string;
}

export interface EmailMessage {
  to: string | string[];
  subject: string;
  html: string;
  attachments?: { filename: string; content: Uint8Array; content_id?: string }[];
}

export function isMailerConfigured(env: MailerEnv): boolean {
  return !!(env.SMTP_HOST && env.SMTP_USER && env.SMTP_PASSWORD);
}

/**
 * nodemailer resolves the host itself and connects to the IP address. Workers check the
 * certificate against the address they connect to, so TLS would fail. Connecting by name works.
 */
function openSocket(host: string, port: number, secure: boolean): Promise<net.Socket> {
  return new Promise((resolve, reject) => {
    const socket = secure
      ? tls.connect({ host, port, servername: host })
      : net.connect({ host, port });
    const timer = setTimeout(() => fail(new Error('SMTP connection timed out')), CONNECT_TIMEOUT_MS);
    const fail = (error: Error) => {
      clearTimeout(timer);
      socket.destroy();
      reject(error);
    };
    socket.once('error', fail);
    socket.once(secure ? 'secureConnect' : 'connect', () => {
      clearTimeout(timer);
      socket.off('error', fail);
      resolve(socket);
    });
  });
}

/** Throws when the SMTP server does not accept the message. */
export async function sendEmail(env: MailerEnv, message: EmailMessage): Promise<void> {
  if (!isMailerConfigured(env)) throw new Error('SMTP is not configured');

  const port = Number(env.SMTP_PORT) || 465;
  const secure = port === 465;
  const isLocal = env.SMTP_HOST === 'localhost' || env.SMTP_HOST === '127.0.0.1';
  const transport = createTransport({
    host: env.SMTP_HOST,
    port,
    secure,
    // Never fall back to sending the password in plain text, except to a local test server.
    requireTLS: !secure && !isLocal,
    auth: { user: env.SMTP_USER, pass: env.SMTP_PASSWORD },
    getSocket: (_options, callback) => {
      openSocket(env.SMTP_HOST!, port, secure).then(
        (connection) => callback(null, { connection, secured: secure }),
        (error) => callback(error, false),
      );
    },
    greetingTimeout: 10_000,
    socketTimeout: 20_000,
  });

  try {
    await transport.sendMail({
      from: { name: FROM_NAME, address: env.SMTP_USER! },
      replyTo: REPLY_TO,
      to: message.to,
      subject: message.subject,
      html: message.html,
      attachments: message.attachments?.map((a) => ({
        filename: a.filename,
        content: Buffer.from(a.content),
        cid: a.content_id,
      })),
    });
  } finally {
    transport.close();
  }
}

/** Sends and records the outcome in the audit log. Never throws; returns whether it was sent. */
export async function sendEmailLogged(
  env: MailerEnv,
  db: any,
  label: string,
  message: EmailMessage,
  details?: any,
): Promise<boolean> {
  const recipients = [message.to].flat().join(', ');
  try {
    await sendEmail(env, message);
    await logAudit(db, 'email', `Sent: ${label} to ${recipients}`, details);
    return true;
  } catch (e: any) {
    console.error(`Email failed (${label}):`, e);
    await logAudit(db, 'email', `Failed: ${label} to ${recipients}: ${e.message}`, details);
    return false;
  }
}
