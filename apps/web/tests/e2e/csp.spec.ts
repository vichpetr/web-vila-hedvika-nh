import { test, expect } from '@playwright/test';

const HEADER = 'content-security-policy-report-only';

test.describe('Content-Security-Policy (Report-Only)', () => {
  test('každá odpověď má vlastní nonce a nese ho každý spustitelný skript', async ({ request }) => {
    const nonces: string[] = [];
    for (const path of ['/cs', '/cs']) {
      const response = await request.get(path);
      const nonce = response.headers()[HEADER]?.match(/'nonce-([^']+)'/)?.[1];
      expect(nonce).toBeTruthy();
      nonces.push(nonce!);

      const scripts = ((await response.text()).match(/<script\b[^>]*>/g) ?? [])
        .filter((tag) => !tag.includes('application/ld+json'));
      expect(scripts.length).toBeGreaterThan(0);
      expect(scripts.filter((tag) => !tag.includes(`nonce="${nonce}"`))).toEqual([]);
    }
    expect(nonces[0]).not.toBe(nonces[1]);
  });

  for (const path of ['/cs', '/en', '/cs/trips', '/cs/rules', '/cs/privacy']) {
    test(`stránka ${path} neporušuje CSP`, async ({ page }) => {
      await page.addInitScript(() => {
        const store = window as unknown as { cspViolations: string[] };
        store.cspViolations = [];
        document.addEventListener('securitypolicyviolation', (event) => {
          store.cspViolations.push(`${event.effectiveDirective} ${event.blockedURI}`);
        });
      });
      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
      // Porušení vznikají i po hydrataci a při odloženém načítání, není na co jiného čekat.
      await page.waitForTimeout(2000);
      const violations = await page.evaluate(() => (window as unknown as { cspViolations: string[] }).cspViolations);
      expect(violations).toEqual([]);
    });
  }

  test('příjem hlášení odpoví 204 i na nesmysl a příliš velké tělo', async ({ request }) => {
    const headers = { 'Content-Type': 'application/csp-report' };
    const report = { 'csp-report': { 'document-uri': 'http://localhost:3000/cs', 'effective-directive': 'img-src', 'blocked-uri': 'https://example.com/a.png' } };
    for (const data of [JSON.stringify(report), 'nesmysl', 'x'.repeat(20_000)]) {
      const response = await request.post('/api/csp-report', { headers, data });
      expect(response.status()).toBe(204);
    }
  });
});
