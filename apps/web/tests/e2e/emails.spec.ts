import { existsSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { test, expect } from '@playwright/test';
import { COLOR_SCHEMES, findScheme } from '../../../packages/shared/src/colorSchemes';
import { parseDeliveryReport, processDeliveryReports } from '../../../packages/shared/src/delivery-reports';
import { purgeEmailLog, recordEmailOpen, withdrawOpenTracking } from '../../../packages/shared/src/email-log';
import { EMAIL_TEMPLATES, sendReservationEmail, sendToGuestAndAdmins } from '../../../packages/shared/src/reservation-email';
import { deliveryReport, startMailServer } from './mail-server';

test.describe('e-mails', () => {
  test.beforeEach(({}, testInfo) => {
    test.skip(testInfo.project.name !== 'chromium-desktop', 'Does not depend on the browser');
  });

  /** The project schema in memory, behind the part of the D1 interface that the e-mails use. */
  function createDb() {
    const sqlite = new DatabaseSync(':memory:');
    sqlite.exec(readFileSync(new URL('../../schema.sql', import.meta.url), 'utf8'));
    sqlite.exec("INSERT INTO users (id, email, role) VALUES ('a', 'spravce@example.test', 'admin')");
    const statement = (sql: string, values: any[] = []): any => ({
      bind: (...v: any[]) => statement(sql, v),
      first: async () => sqlite.prepare(sql).get(...values) ?? null,
      all: async () => ({ results: sqlite.prepare(sql).all(...values) }),
      run: async () => ({ meta: { changes: Number(sqlite.prepare(sql).run(...values).changes) } }),
    });
    return {
      sqlite,
      d1: { prepare: (sql: string) => statement(sql), batch: (list: any[]) => Promise.all(list.map((s) => s.run())) },
      log: () => sqlite.prepare('SELECT * FROM email_log ORDER BY id').all() as any[],
      addReservation(fields: Record<string, string | null> = {}) {
        const row: Record<string, any> = {
          first_name: 'Jana', last_name: 'Nováková', email: 'host@example.test', phone: '+420777666555', guests: 2,
          date_from: '2027-05-01', date_to: '2027-05-04', price: 10500, status: 'pending', variable_symbol: '123',
          created_at: '2027-01-01', ...fields,
        };
        const keys = Object.keys(row);
        const { lastInsertRowid } = sqlite.prepare(
          `INSERT INTO reservations (${keys.join(', ')}) VALUES (${keys.map(() => '?').join(', ')})`
        ).run(...Object.values(row));
        return sqlite.prepare('SELECT * FROM reservations WHERE id = ?').get(lastInsertRowid) as any;
      },
    };
  }

  const envFor = (server: { smtpPort: number; imapPort: number }) => ({
    SMTP_HOST: '127.0.0.1', SMTP_PORT: server.smtpPort, SMTP_USER: 'noreply@example.test', SMTP_PASSWORD: 'x',
    IMAP_HOST: '127.0.0.1', IMAP_PORT: server.imapPort, APP_URL: 'https://web.example',
  });

  const sample = {
    firstName: '<b>Jana</b>', lastName: 'Nováková', email: 'host@example.test', phone: '', guests: 2,
    dateFrom: '2027-05-01', dateTo: '2027-05-04', totalPrice: 10500, variableSymbol: '123',
    bankAccount: '123456789/0800', paymentDueDate: '2027-04-21', baseUrl: 'https://web.example',
  };

  test('every template uses the colours and the logo of the scheme and escapes the guest data', async () => {
    const scheme = findScheme('modra');
    for (const audiences of Object.values(EMAIL_TEMPLATES)) {
      for (const template of [audiences.guest, audiences.admin]) {
        if (!template) continue;
        for (const lang of ['cs', 'en', null] as const) {
          const { subject, html } = await template({ ...sample, scheme, lang });
          expect(subject).not.toBe('');
          expect(html).toContain(scheme.colors.surface);
          expect(html).toContain('https://web.example/email/logo-modra.png');
          expect(html).not.toContain('<b>Jana</b>');
          if (template === audiences.guest) expect(html).not.toContain('Jana');
          expect(html).not.toMatch(/undefined|\{\{/);
          expect(html).not.toContain('/api/email-open/');
        }
      }
    }
  });

  test('e-mails asking for a payment carry the QR code', async () => {
    for (const kind of ['booking', 'booking-updated', 'payment-reminder'] as const) {
      const { html, attachments } = await EMAIL_TEMPLATES[kind].guest({ ...sample, lang: 'cs' });
      expect(html).toContain('src="cid:qr-payment-code"');
      expect(attachments).toHaveLength(1);
    }
  });

  test('every colour scheme has its logo for e-mails', () => {
    for (const { id } of COLOR_SCHEMES) {
      expect(existsSync(new URL(`../../public/email/logo-${id}.png`, import.meta.url)), id).toBe(true);
    }
  });

  test('language follows the profile, then the reservation; without either both are used', async () => {
    const server = await startMailServer();
    const db = createDb();
    const reservation = db.addReservation({ lang: 'en' });
    await sendReservationEmail(envFor(server), db.d1, 'paid', 'guest', reservation);
    await sendReservationEmail(envFor(server), db.d1, 'paid', 'guest', { ...reservation, lang: null });
    db.sqlite.exec("INSERT INTO users (id, email, lang) VALUES ('h', 'host@example.test', 'cs')");
    await sendReservationEmail(envFor(server), db.d1, 'paid', 'guest', reservation);
    await sendReservationEmail(envFor(server), db.d1, 'paid', 'admin', reservation);
    server.close();
    expect(db.log().map((e) => e.lang)).toEqual(['en', null, 'cs', 'cs']);
    expect(server.received).toHaveLength(4);
  });

  test('records what happened to each e-mail', async () => {
    const server = await startMailServer();
    const db = createDb();
    const env = envFor(server);
    expect(await sendToGuestAndAdmins(env, db.d1, 'cancel', db.addReservation())).toBe(true);
    expect(await sendReservationEmail(env, db.d1, 'paid', 'guest', db.addReservation({ email: 'odmitnuto@example.test' }))).toBe(false);
    expect(await sendReservationEmail({}, db.d1, 'paid', 'guest', db.addReservation())).toBe(false);
    expect(db.log().map((e) => e.status)).toEqual(['sent', 'sent', 'failed', 'failed']);
    expect(db.log()[2].error).toContain('550');

    const guest = db.log().find((e) => e.audience === 'guest');
    const admin = db.log().find((e) => e.audience === 'admin');
    expect(server.received.find((m) => m.recipients[0] === 'host@example.test')!.envelope.join()).toContain(`ENVID=${guest.message_id}`);

    server.mailbox.push(
      'From: host@example.test\r\nSubject: Dotaz\r\n\r\nAction: failed\r\n',
      deliveryReport(guest.message_id, 'host@example.test', 'delayed'),
      deliveryReport(admin.message_id, 'spravce@example.test', 'relayed'),
    );
    expect(await processDeliveryReports(env, db.d1)).toBe(1);
    // A report without our id is matched by the address.
    server.mailbox.push(deliveryReport('', 'host@example.test', 'failed').replace(/^Date: .*$/m, `Date: ${new Date(Date.now() + 5000).toUTCString()}`));
    expect(await processDeliveryReports(env, db.d1)).toBe(1);
    expect(await processDeliveryReports(env, db.d1)).toBe(0);
    server.close();
    expect(db.log().find((e) => e.id === guest.id)).toMatchObject({ status: 'bounced', error: expect.stringContaining('User unknown') });
    expect(db.log().find((e) => e.id === admin.id).status).toBe('delivered');
  });

  test('a message that only mentions a failed delivery is not a report', () => {
    expect(parseDeliveryReport('From: host@example.test\r\n\r\nAction: failed')).toBeNull();
  });

  test('opening is tracked only with the consent and withdrawing it deletes the record', async () => {
    const server = await startMailServer();
    const db = createDb();
    await sendReservationEmail(envFor(server), db.d1, 'paid', 'guest', db.addReservation());
    await sendReservationEmail(envFor(server), db.d1, 'paid', 'guest', db.addReservation({ open_tracking_consent_at: '2027-01-01' }));
    server.close();
    const [without, withConsent] = db.log();
    expect(without.open_token).toBeNull();
    const token = withConsent.open_token;

    await recordEmailOpen(db.d1, token);
    expect(db.log()[1].opened_at).not.toBeNull();
    expect(await withdrawOpenTracking(db.d1, 'neznamy')).toBe(false);
    expect(await withdrawOpenTracking(db.d1, token)).toBe(true);
    await recordEmailOpen(db.d1, token);
    expect(db.log()[1].opened_at).toBeNull();
  });

  test('records older than 12 months are deleted', async () => {
    const server = await startMailServer();
    const db = createDb();
    for (let i = 0; i < 2; i++) await sendReservationEmail(envFor(server), db.d1, 'paid', 'guest', db.addReservation());
    server.close();
    const old = new Date();
    old.setUTCMonth(old.getUTCMonth() - 12);
    old.setUTCDate(old.getUTCDate() - 2);
    db.sqlite.prepare('UPDATE email_log SET created_at = ? WHERE id = 1').run(old.toISOString());
    expect(await purgeEmailLog(db.d1)).toBe(1);
    expect(db.log()).toHaveLength(1);
  });
});

test('withdrawal page asks before it changes anything and is not indexed', async ({ page }) => {
  await page.goto('/cs/email-tracking/neznamy');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
  await page.getByRole('button', { name: 'Odvolat souhlas' }).click();
  await expect(page.getByText('Souhlas se nepodařilo odvolat.')).toBeVisible();
});

test('the pixel always answers with an image and the overview is only for administrators', async ({ request }) => {
  const pixel = await request.get('/api/email-open/neznamy');
  expect(pixel.headers()).toMatchObject({ 'content-type': 'image/gif', 'cache-control': 'no-store' });
  expect((await request.post('/api/admin/check-delivery')).status()).toBe(401);
  expect((await request.post('/api/account/language', { data: { lang: 'en' } })).status()).toBe(401);
});
