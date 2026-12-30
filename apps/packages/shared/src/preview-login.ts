// Google accepts only redirect URIs registered in advance, but every preview has its own
// host. All previews therefore share one registered URI on the cron worker, which sends the
// visitor back to the preview named in the OAuth state. The authorization code is useless on
// its own: the preview still needs the client secret and the PKCE verifier from its cookie.

export const PREVIEW_LOGIN_PATH = '/auth/google-preview';

const PREVIEW_HOST = /^[a-z0-9-]+-web-vila-hedvika-nh\.petr-c3c\.workers\.dev$/;

/** Appends the preview host to the random OAuth state. */
export const withPreviewHost = (state: string, previewOrigin: string) =>
  `${state}.${new URL(previewOrigin).host}`;

/** Callback URL of the preview that started the login, or null if the state names no preview. */
export function getPreviewCallbackUrl(params: URLSearchParams): string | null {
  const state = params.get('state') ?? '';
  const host = state.slice(state.indexOf('.') + 1);
  if (!state.includes('.') || !PREVIEW_HOST.test(host)) return null;

  const target = new URL(`https://${host}/api/auth/callback/google`);
  for (const name of ['code', 'state', 'error']) {
    const value = params.get(name);
    if (value) target.searchParams.set(name, value);
  }
  return target.toString();
}
