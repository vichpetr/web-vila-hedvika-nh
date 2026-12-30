import { getRuntime } from "./cloudflare";
import { languages, defaultLang } from "@/i18n/ui";
import { OG_IMAGE } from "./images";

/** Used when APP_URL is absent (build time, local dev). Keep in sync with wrangler.jsonc vars.APP_URL. */
export const FALLBACK_SITE_URL = "https://www.vila-hedvika.net";

export function getSiteUrl(): string {
  const url = getRuntime().env.APP_URL || FALLBACK_SITE_URL;
  return url.replace(/\/+$/, "");
}

/** The canonical production host. Anything else (preview *.workers.dev) must stay out of the index. */
export const PRODUCTION_HOST = "www.vila-hedvika.net";

export function isProductionHost(): boolean {
  try {
    return new URL(getSiteUrl()).host === PRODUCTION_HOST;
  } catch {
    return false;
  }
}

export type Lang = keyof typeof languages;

export function isLang(value: string): value is Lang {
  return Object.prototype.hasOwnProperty.call(languages, value);
}

/**
 * Per-page Open Graph. Next.js merges `openGraph` shallowly, so a page that declares
 * its own og block drops the layout's image entirely. Build it here so no page can.
 */
export function buildOpenGraph(opts: {
  lang: Lang;
  title: string;
  description: string;
  path?: string;
  locale: string;
  siteName: string;
}) {
  const { lang, title, description, path = "", locale, siteName } = opts;
  return {
    title,
    description,
    url: `/${lang}${path}`,
    siteName,
    locale: locale.replace("-", "_"),
    type: "website" as const,
    images: [{ ...OG_IMAGE, alt: siteName }],
  };
}

/**
 * Per-page canonical + hreflang. Next.js merges `alternates` shallowly, so a page that
 * omits this inherits the layout's canonical and silently declares itself a duplicate
 * of the homepage. Every indexable page must call this with its own path.
 */
export function buildAlternates(lang: Lang, path = "") {
  const languageAlternates: Record<string, string> = {};
  for (const code of Object.keys(languages)) {
    languageAlternates[code] = `/${code}${path}`;
  }
  languageAlternates["x-default"] = `/${defaultLang}${path}`;

  return {
    canonical: `/${lang}${path}`,
    languages: languageAlternates,
  };
}
