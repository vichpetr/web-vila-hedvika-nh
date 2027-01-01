export const CSP_REPORT_PATH = "/api/csp-report";

const TURNSTILE = "https://challenges.cloudflare.com";
// Google Analytics, načítá se až po souhlasu (src/lib/analytics.ts).
const GOOGLE_TAG = "https://www.googletagmanager.com";
const GOOGLE_ANALYTICS = ["https://*.google-analytics.com", "https://*.analytics.google.com", GOOGLE_TAG];

function reviewsOrigin(): string {
  try {
    return new URL(process.env.NEXT_PUBLIC_REVIEWS_API_URL || "").origin;
  } catch {
    return "";
  }
}

export function buildCsp(nonce: string): string {
  const isDev = process.env.NODE_ENV === "development";
  const directives: Record<string, string[]> = {
    "default-src": ["'self'"],
    "script-src": ["'self'", `'nonce-${nonce}'`, TURNSTILE, GOOGLE_TAG, ...(isDev ? ["'unsafe-eval'"] : [])],
    // Styly mají 'unsafe-inline' záměrně: barevné schéma, framer-motion i galerie zapisují
    // atributy style, na které nonce neplatí.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:", ...GOOGLE_ANALYTICS],
    "font-src": ["'self'"],
    // api.vila-hedvika.net volá WebMCP napevno, i když build míří recenze jinam.
    "connect-src": [...new Set(["'self'", "https://api.vila-hedvika.net", reviewsOrigin(), ...GOOGLE_ANALYTICS])].filter(Boolean),
    "frame-src": ["'self'", TURNSTILE],
    "object-src": ["'none'"],
    "base-uri": ["'self'"],
    "form-action": ["'self'"],
    "frame-ancestors": ["'self'"],
    "report-uri": [CSP_REPORT_PATH],
  };
  return Object.entries(directives)
    .map(([name, values]) => `${name} ${values.join(" ")}`)
    .join("; ");
}
