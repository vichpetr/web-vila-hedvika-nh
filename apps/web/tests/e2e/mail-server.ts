import net from 'node:net';
import type { AddressInfo } from 'node:net';

export interface ReceivedMail { recipients: string[]; envelope: string[]; raw: string }

/**
 * SMTP server (with delivery reports) and an IMAP mailbox on localhost, so tests never send
 * a real e-mail. Recipients starting with "odmitnuto" are refused.
 */
export async function startMailServer(ports = { smtp: 0, imap: 0 }) {
  const received: ReceivedMail[] = [];
  const mailbox: string[] = [];

  const smtp = net.createServer((socket) => {
    let buffer = '';
    let inData = false;
    let envelope: string[] = [];
    let recipients: string[] = [];
    const reply = (line: string) => socket.write(`${line}\r\n`);
    reply('220 localhost ESMTP');
    socket.on('error', () => {});
    socket.on('data', (chunk) => {
      buffer += chunk.toString('latin1');
      for (;;) {
        if (inData) {
          const end = buffer.indexOf('\r\n.\r\n');
          if (end < 0) return;
          received.push({ recipients, envelope, raw: buffer.slice(0, end) });
          buffer = buffer.slice(end + 5);
          inData = false; envelope = []; recipients = [];
          reply('250 accepted');
          continue;
        }
        const end = buffer.indexOf('\r\n');
        if (end < 0) return;
        const line = buffer.slice(0, end);
        buffer = buffer.slice(end + 2);
        if (/^EHLO/i.test(line)) socket.write('250-localhost\r\n250-AUTH PLAIN\r\n250 DSN\r\n');
        else if (/^AUTH/i.test(line)) reply('235 ok');
        else if (/^MAIL FROM/i.test(line)) { envelope = [line]; recipients = []; reply('250 ok'); }
        else if (/^RCPT TO/i.test(line)) {
          const address = line.match(/<(.*?)>/)![1];
          if (address.startsWith('odmitnuto')) { reply('550 5.1.1 Mailbox does not exist'); continue; }
          envelope.push(line); recipients.push(address); reply('250 ok');
        } else if (/^DATA/i.test(line)) { inData = true; reply('354 go'); }
        else if (/^QUIT/i.test(line)) { reply('221 bye'); socket.end(); }
        else reply('250 ok');
      }
    });
  });

  const imap = net.createServer((socket) => {
    socket.on('error', () => {});
    socket.write('* OK ready\r\n');
    let buffer = '';
    socket.on('data', (chunk) => {
      buffer += chunk.toString('latin1');
      let end: number;
      while ((end = buffer.indexOf('\r\n')) >= 0) {
        const [tag, ...rest] = buffer.slice(0, end).split(' ');
        buffer = buffer.slice(end + 2);
        const command = rest.join(' ');
        if (command.startsWith('UID SEARCH')) socket.write(`* SEARCH ${mailbox.map((_, i) => i + 1).join(' ')}\r\n`);
        const uid = command.match(/^UID FETCH (\d+)/)?.[1];
        if (uid) {
          const mail = mailbox[Number(uid) - 1];
          socket.write(`* ${uid} FETCH (UID ${uid} BODY[]<0> {${mail.length}}\r\n${mail})\r\n`);
        }
        socket.write(`${tag} OK done\r\n`);
      }
    });
  });

  const listen = (server: net.Server, port: number) => new Promise<number>((resolve) => {
    server.listen(port, '127.0.0.1', () => resolve((server.address() as AddressInfo).port));
  });
  return {
    received,
    mailbox,
    smtpPort: await listen(smtp, ports.smtp),
    imapPort: await listen(imap, ports.imap),
    close: () => { smtp.close(); imap.close(); },
  };
}

/** The report a mail server returns to the sender. */
export const deliveryReport = (id: string, recipient: string, action: 'failed' | 'delayed' | 'relayed') => [
  'From: MAILER-DAEMON@email.example',
  `Date: ${new Date().toUTCString()}`,
  'Subject: Delivery Status Notification',
  'Content-Type: multipart/report; report-type=delivery-status; boundary="b"',
  '', '--b', 'Content-Type: message/delivery-status', '',
  'Reporting-MTA: dns; mx.example', '',
  `Final-Recipient: rfc822; ${recipient}`,
  `Action: ${action}`,
  `Status: ${action === 'failed' ? '5.1.1' : '2.0.0'}`,
  ...(action === 'failed' ? ['Diagnostic-Code: smtp; 550 5.1.1 User unknown'] : []),
  '', '--b', 'Content-Type: text/rfc822-headers', '',
  ...(id ? [`Message-ID: <${id}@vila-hedvika.net>`] : []),
  '', '--b--', '',
].join('\r\n');
