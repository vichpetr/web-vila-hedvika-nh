import type { NextConfig } from "next";

// Reviews API = the cron worker's public /reviews endpoint. NEXT_PUBLIC_* is baked
// into the client bundle at build time (unlike APP_URL, which is a runtime var), so we
// pick the URL by branch here — mirroring how APP_URL is split between prod and preview.
//
// Cloudflare Pages sets CF_PAGES_BRANCH during the build. "main" = production.
// A NEXT_PUBLIC_REVIEWS_API_URL set in the Pages dashboard still wins (override/local dev).
//
// 👉 FILL IN both cron-worker URLs below (Workers dashboard → web-vila-hedvika-nh-cron
//    → Settings → Domains & Routes / workers.dev). Keep the trailing /reviews.
const REVIEWS_API = {
  production: "https://web-vila-hedvika-nh-cron.EXAMPLE-ACCOUNT.workers.dev/reviews",
  preview: "https://web-vila-hedvika-nh-cron-preview.EXAMPLE-ACCOUNT.workers.dev/reviews",
};

const isProdBranch = process.env.CF_PAGES_BRANCH === "main";
const reviewsApiUrl =
  process.env.NEXT_PUBLIC_REVIEWS_API_URL ||
  (isProdBranch ? REVIEWS_API.production : REVIEWS_API.preview);

const nextConfig: NextConfig = {
  env: {
    NEXT_PUBLIC_REVIEWS_API_URL: reviewsApiUrl,
  },
  images: {
    unoptimized: true,
  },
  serverExternalPackages: ["lucia", "@lucia-auth/adapter-sqlite", "qrcode-generator", "lightningcss", "@tailwindcss/oxide", "resend"],
};

export default nextConfig;
