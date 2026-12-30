import { PREVIEW_LOGIN_PATH } from '../../packages/shared/src/preview-login';

export const REVIEWS_URL = 'https://api.vila-hedvika.net/reviews';

// Each public domain serves one purpose. Manual triggers stay on the workers.dev address.
const DOMAIN_PATH: Record<string, string> = {
  'mcp.vila-hedvika.net': '/mcp',
  'api.vila-hedvika.net': '/reviews',
  'auth.vila-hedvika.net': PREVIEW_LOGIN_PATH,
};

/** Where a request on a public domain goes: 'serve', 'not-found', or a URL to redirect to. */
export function routeByDomain({ hostname, pathname }: URL): string {
  const path = DOMAIN_PATH[hostname];
  if (!path || pathname === path) return 'serve';
  // Reviews used to live here; open pages and AI clients may still know the old address.
  if (hostname === 'mcp.vila-hedvika.net' && pathname === '/reviews') return REVIEWS_URL;
  return 'not-found';
}
