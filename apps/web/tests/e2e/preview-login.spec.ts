import { test, expect } from '@playwright/test';
import { getPreviewCallbackUrl, withPreviewHost } from '../../../packages/shared/src/preview-login';

const PREVIEW = 'https://my-branch-web-vila-hedvika-nh.petr-c3c.workers.dev';

test('returns the login to the preview it started on', () => {
  const state = withPreviewHost('random_state-1', PREVIEW);
  const target = getPreviewCallbackUrl(new URLSearchParams({ code: '4/abc', state, scope: 'email' }));
  expect(target).toBe(`${PREVIEW}/api/auth/callback/google?${new URLSearchParams({ code: '4/abc', state })}`);
});

test('never redirects anywhere but to a preview of this site', () => {
  for (const host of [
    '',
    'evil.com',
    'www.vila-hedvika.net',
    'x-izodiamant.petr-c3c.workers.dev',
    'x-web-vila-hedvika-nh.petr-c3c.workers.dev.evil.com',
    'x-web-vila-hedvika-nh.other.workers.dev',
    'evil.com/x-web-vila-hedvika-nh.petr-c3c.workers.dev',
    'user@x-web-vila-hedvika-nh.petr-c3c.workers.dev',
    'x-web-vila-hedvika-nh.petr-c3c.workers.dev\n',
  ]) {
    expect(getPreviewCallbackUrl(new URLSearchParams({ code: 'c', state: `random.${host}` })), host).toBeNull();
  }
  expect(getPreviewCallbackUrl(new URLSearchParams({ code: 'c', state: 'random' }))).toBeNull();
  expect(getPreviewCallbackUrl(new URLSearchParams())).toBeNull();
});
