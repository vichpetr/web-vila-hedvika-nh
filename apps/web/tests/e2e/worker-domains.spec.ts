import { test, expect } from '@playwright/test';
import { routeByDomain } from '../../../cron/src/hosts';

const route = (url: string) => routeByDomain(new URL(url));

test('each public domain serves only its own purpose', () => {
  expect(route('https://mcp.vila-hedvika.net/mcp')).toBe('serve');
  expect(route('https://api.vila-hedvika.net/reviews')).toBe('serve');
  expect(route('https://auth.vila-hedvika.net/google-preview?state=a.b')).toBe('serve');

  for (const url of [
    'https://mcp.vila-hedvika.net/google-preview',
    'https://mcp.vila-hedvika.net/fio',
    'https://api.vila-hedvika.net/mcp',
    'https://api.vila-hedvika.net/',
    'https://auth.vila-hedvika.net/reviews',
  ]) {
    expect(route(url), url).toBe('not-found');
  }
});

test('the old reviews address redirects and workers.dev keeps every route', () => {
  expect(route('https://mcp.vila-hedvika.net/reviews')).toBe('https://api.vila-hedvika.net/reviews');
  expect(route('https://web-vila-hedvika-nh-cron.petr-c3c.workers.dev/fio')).toBe('serve');
});
