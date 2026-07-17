// Client-safe constants: no server-only imports, so client components may import this.
// (lib/site.ts pulls in @cloudflare/next-on-pages and must stay server-side.)

/** Homepage LCP image, preloaded from [lang]/page.tsx. */
export const HERO_SRC = "/images/home-page-foto.jpg";

export const OG_IMAGE = {
  url: "/images/og-image.jpg",
  width: 1200,
  height: 630,
};
