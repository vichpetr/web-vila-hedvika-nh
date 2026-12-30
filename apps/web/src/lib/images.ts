// Client-safe constants: no server-only imports, so client components may import this.
// (lib/site.ts pulls in @opennextjs/cloudflare and must stay server-side.)

/**
 * Reviews API — the cron worker's public /reviews endpoint. Set at build time via
 * NEXT_PUBLIC_REVIEWS_API_URL (see REVIEWS.md). Empty = reviews UI stays hidden.
 */
export const REVIEWS_API_URL = process.env.NEXT_PUBLIC_REVIEWS_API_URL || '';

/** Homepage LCP image (HeroSlideshow.tsx). React preloads it from fetchPriority="high"; the 736 KB JPEG is only the src fallback. */
export const HERO_SRC = "/images/home-page-foto.jpg";
export const HERO_SRCSET = [828, 1280, 1920]
  .map((w) => `/images/home-page-foto-${w}.webp ${w}w`)
  .join(", ");
export const HERO_SIZES = "(min-width: 1024px) 620px, 100vw";

export const OG_IMAGE = {
  url: "/images/og-image.jpg",
  width: 1200,
  height: 630,
};
