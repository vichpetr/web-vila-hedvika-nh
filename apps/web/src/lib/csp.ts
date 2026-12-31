export const CSP_REPORT_PATH = "/api/csp-report";

const TURNSTILE = "https://challenges.cloudflare.com";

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
    "script-src": ["'self'", `'nonce-${nonce}'`, TURNSTILE, ...(isDev ? ["'unsafe-eval'"] : [])],
    // Styly mají 'unsafe-inline' záměrně: barevné schéma, framer-motion i galerie zapisují
    // atributy style, na které nonce neplatí.
    "style-src": ["'self'", "'unsafe-inline'"],
    "img-src": ["'self'", "data:"],
    "font-src": ["'self'"],
    // api.vila-hedvika.net volá WebMCP napevno, i když build míří recenze jinam.
    "connect-src": [...new Set(["'self'", "https://api.vila-hedvika.net", reviewsOrigin()])].filter(Boolean),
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
