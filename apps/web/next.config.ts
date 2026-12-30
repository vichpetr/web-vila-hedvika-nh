import type { NextConfig } from "next";

// Reviews API = the cron worker's public /reviews endpoint. NEXT_PUBLIC_* is baked
// into the client bundle at build time (unlike APP_URL, which is a runtime var).
//
// Workers Builds sets WORKERS_CI_BRANCH during the build. Production AND previews
// both read the production worker at api.vila-hedvika.net: /reviews is public,
// read-only and identical for every branch, while per-branch worker previews
// (<branch>-...workers.dev) don't exist — the cron worker is deployed manually, so
// deriving such a URL left every preview without reviews. A dashboard/local
// NEXT_PUBLIC_REVIEWS_API_URL still wins.
const branch = process.env.WORKERS_CI_BRANCH || "";

// The Turnstile widget needs its site key at build time, while the server demands a token
// whenever TURNSTILE_SECRET_KEY is set. A production build without the key would ship a
// form that nobody can submit, so refuse to build it.
if (branch === "main" && !process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) {
  throw new Error("NEXT_PUBLIC_TURNSTILE_SITE_KEY is missing from the Workers Builds build variables.");
}

let reviewsApiUrl = process.env.NEXT_PUBLIC_REVIEWS_API_URL || "";
if (!reviewsApiUrl && branch) {
  reviewsApiUrl = "https://api.vila-hedvika.net/reviews";
  // No branch (e.g. plain local build) → leave empty; reviews UI stays hidden.
}

// Agent-discovery Link relations (RFC 8288). Set here rather than in public/_headers,
// which only applies to static assets, not to pages rendered by the Worker.
const DISCOVERY_LINK = [
  '</llms.txt>; rel="service-doc"',
  '</.well-known/api-catalog>; rel="api-catalog"',
  '</.well-known/agent-card.json>; rel="agent-card"',
  '</.well-known/mcp/server-card.json>; rel="mcp-server"',
].join(", ");

// Bezpečnostní hlavičky pro všechny odpovědi (stránky, admin i API). Nastavené tady,
// protože public/_headers se vztahuje jen na statické soubory, ne na odpovědi Workeru.
// HSTS záměrně krátké a bez includeSubDomains/preload (mcp., api. a auth.vila-hedvika.net
// obsluhuje samostatný Worker); zvýšit po týdnu provozu. CSP zde není: přijde samostatně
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
  serverExternalPackages: ["lucia", "@lucia-auth/adapter-sqlite", "qrcode-generator", "lightningcss", "@tailwindcss/oxide", "nodemailer"],
};

export default nextConfig;
