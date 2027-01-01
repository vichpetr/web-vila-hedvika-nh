import { PRODUCTION_HOST } from './site-host';

// Google Analytics 4, property vila-hedvika.net. The measurement ID is public.
export const GA_ID = 'G-65SDQQDV2W';
const CONSENT_KEY = 'analytics-consent-v1';
const LIFETIME_SECONDS = 180 * 24 * 60 * 60;
// Czech DPA: do not ask again for at least 6 months after a refusal (the longest half-year has 184 days).
const CHOICE_SECONDS = 184 * 24 * 60 * 60;

export const OPEN_SETTINGS_EVENT = 'analytics:open-settings';
export type Consent = 'granted' | 'denied';

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

let started = false;

/** Only public pages on the production host. Administration, guest account and token links never. */
export function isMeasured(pathname: string): boolean {
  return window.location.hostname === PRODUCTION_HOST
    && !/^\/(cs|en)\/(admin|account|email-tracking)(\/|$)/.test(pathname);
}

export function readConsent(): Consent | null {
  try {
    const stored = JSON.parse(localStorage.getItem(CONSENT_KEY) ?? 'null');
    const age = Date.now() - stored?.time;
    const valid = age >= 0 && age < CHOICE_SECONDS * 1000;
    return valid && ['granted', 'denied'].includes(stored.value) ? stored.value : null;
  } catch {
    return null;
  }
}

/** Path and campaign tags only: a booking link carries an access token in its query. */
export function analyticsLocation(href: string): string {
  const url = new URL(href);
  const clean = new URL(url.pathname, url.origin);
  for (const key of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_id', 'utm_content', 'utm_term']) {
    const value = url.searchParams.get(key);
    if (value && /^[a-zA-Z0-9_.~-]{1,100}$/.test(value)) clean.searchParams.set(key, value);
  }
  return clean.href;
}

function setDisabled(disabled: boolean): void {
  (window as unknown as Record<string, boolean>)[`ga-disable-${GA_ID}`] = disabled;
}

/** Consent withdrawn in another tab stops this one too. */
function stopOnWithdrawal(): void {
  if (readConsent() !== 'granted') {
    setDisabled(true);
    window.location.reload();
  }
}

/** Loads the Google tag on first use. Call only with consent: Google gets no request before it. */
export function trackPage(): void {
  const page = { page_location: analyticsLocation(window.location.href), page_title: document.title };
  if (started) {
    window.gtag?.('set', page);
    window.gtag?.('event', 'page_view', page);
    return;
  }
  started = true;
  setDisabled(false);
  window.addEventListener('storage', stopOnWithdrawal);
  const layer = (window.dataLayer = window.dataLayer || []);
  window.gtag = function () {
    // gtag.js only understands the Arguments object, not an array.
    // eslint-disable-next-line prefer-rest-params
    layer.push(arguments);
  };
  window.gtag('consent', 'default', {
    analytics_storage: 'granted',
    ad_storage: 'denied',
    ad_user_data: 'denied',
    ad_personalization: 'denied',
  });
  const settings = {
    send_page_view: false,
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    cookie_expires: LIFETIME_SECONDS,
  };
  // 'js' sends the first page view at once and ignores 'config', so everything it needs is set before it.
  window.gtag('set', { ...settings, ...page, page_referrer: document.referrer ? `${new URL(document.referrer).origin}/` : '' });
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, settings);
  window.gtag('event', 'page_view', page);
  const script = document.createElement('script');
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${GA_ID}`;
  document.head.appendChild(script);
}

export function clearAnalyticsCookies(): void {
  const host = window.location.hostname.split('.');
  const domains = ['', ...host.map((_, i) => `; Domain=${host.slice(i).join('.')}`)];
  for (const cookie of document.cookie.split(';')) {
    const name = cookie.trim().split('=')[0];
    if (name !== '_ga' && !name.startsWith('_ga_')) continue;
    for (const domain of domains) document.cookie = `${name}=; Max-Age=0; Path=/${domain}`;
  }
}

export function saveConsent(value: Consent): void {
  let saved = true;
  try {
    localStorage.setItem(CONSENT_KEY, JSON.stringify({ value, time: Date.now() }));
  } catch {
    saved = false;
  }
  if (value === 'granted' && saved) {
    if (!started && isMeasured(window.location.pathname)) trackPage();
    return;
  }
  setDisabled(true);
  clearAnalyticsCookies();
  if (started) window.location.reload();
}

export function trackEvent(name: string, params: Record<string, string | number> = {}): void {
  if (started && isMeasured(window.location.pathname)) window.gtag?.('event', name, params);
}
