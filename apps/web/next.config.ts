import type { NextConfig } from "next";

// Reviews API = the cron worker's public /reviews endpoint. NEXT_PUBLIC_* is baked
// into the client bundle at build time (unlike APP_URL, which is a runtime var).
//
// Cloudflare Pages sets CF_PAGES_BRANCH during the build. Production AND previews
// both read the production worker at mcp.vila-hedvika.net: /reviews is public,
// read-only and identical for every branch, while per-branch worker previews
// (<branch>-...workers.dev) don't exist — the cron worker is deployed manually, so
// deriving such a URL left every preview without reviews. A dashboard/local
// NEXT_PUBLIC_REVIEWS_API_URL still wins.
const branch = process.env.CF_PAGES_BRANCH || "";

let reviewsApiUrl = process.env.NEXT_PUBLIC_REVIEWS_API_URL || "";
if (!reviewsApiUrl && branch) {
  reviewsApiUrl = "https://mcp.vila-hedvika.net/reviews";
  // No branch (e.g. plain local build) → leave empty; reviews UI stays hidden.
}

// Agent-discovery Link relations (RFC 8288). Set here rather than in middleware or
// public/_headers: middleware headers get overwritten by the page response on
// Cloudflare Pages, and _headers only applies to static assets, not SSR functions.
const DISCOVERY_LINK = [
  '</llms.txt>; rel="service-doc"',
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</.well-known/agent-card.json>; rel="agent-card"',
  '</.well-known/mcp/server-card.json>; rel="mcp-server"',
].join(", ");

// Bezpečnostní hlavičky pro všechny odpovědi (stránky, admin i API). Nastavené tady,
// protože public/_headers se na Cloudflare Pages vztahuje jen na statické soubory.
// HSTS záměrně krátké a bez includeSubDomains/preload (mcp.vila-hedvika.net je
// samostatný Worker); zvýšit po týdnu provozu. CSP zde není: přijde samostatně
// nejdřív jako Report-Only, až bude znám úplný seznam zdrojů (Google OAuth, Turnstile,
// Mapy, obrázky).
const SECURITY_HEADERS = [
  { key: "Strict-Transport-Security", value: "max-age=86400" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "SAMEORIGIN" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  async headers() {
    return [
      { source: "/:path*", headers: SECURITY_HEADERS },
      {
        source: "/:path((?:cs|en)?)",
        headers: [
          { key: "Link", value: DISCOVERY_LINK },
          { key: "Vary", value: "Accept" },
        ],
      },
    ];
  },
  env: {
    NEXT_PUBLIC_REVIEWS_API_URL: reviewsApiUrl,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["lucia", "@lucia-auth/adapter-sqlite", "qrcode-generator", "lightningcss", "@tailwindcss/oxide", "resend"],
};

export default nextConfig;
