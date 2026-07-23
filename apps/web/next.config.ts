import type { NextConfig } from "next";

// Reviews API = the cron worker's public /reviews endpoint. NEXT_PUBLIC_* is baked
// into the client bundle at build time (unlike APP_URL, which is a runtime var), so we
// pick the URL by branch here — mirroring how APP_URL is split between prod and preview.
//
// Cloudflare Pages sets CF_PAGES_BRANCH during the build. The cron worker is exposed at:
//   production  →  mcp.vila-hedvika.net (custom domain on the worker)
//   preview     →  <branch>-web-vila-hedvika-nh-cron.petr-c3c.workers.dev
// where <branch> is the branch name sanitised the way Cloudflare aliases it
// (lowercase, non-alphanumerics → "-"). A dashboard/local NEXT_PUBLIC_REVIEWS_API_URL
// still wins.
const CRON_WORKER_HOST = "web-vila-hedvika-nh-cron.petr-c3c.workers.dev";

const branch = process.env.CF_PAGES_BRANCH || "";
const branchAlias = branch.toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "");

let reviewsApiUrl = process.env.NEXT_PUBLIC_REVIEWS_API_URL || "";
if (!reviewsApiUrl) {
  if (branch === "main") {
    reviewsApiUrl = "https://mcp.vila-hedvika.net/reviews";
  } else if (branchAlias) {
    reviewsApiUrl = `https://${branchAlias}-${CRON_WORKER_HOST}/reviews`;
  }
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

const nextConfig: NextConfig = {
  async headers() {
    return [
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
