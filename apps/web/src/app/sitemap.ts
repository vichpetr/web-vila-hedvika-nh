import type { MetadataRoute } from "next";
import { languages } from "@/i18n/ui";
import { getSiteUrl } from "@/lib/site";
import { TRIPS } from "@/lib/trips";

export const dynamic = "force-dynamic";

/** Public, indexable paths only — /admin and /account are auth-gated and must stay out. */
const PATHS = [
  { path: "", priority: 1 },
  { path: "/rules", priority: 0.8 },
  { path: "/trips", priority: 0.6 },
  { path: "/privacy", priority: 0.2 },
  ...TRIPS.map(({ path }) => ({ path, priority: 0.7 })),
];

export default function sitemap(): MetadataRoute.Sitemap {
  const site = getSiteUrl();
  const codes = Object.keys(languages);

  return PATHS.flatMap(({ path, priority }) =>
    codes.map((lang) => ({
      url: `${site}/${lang}${path}`,
      changeFrequency: "monthly" as const,
      priority,
      alternates: {
        languages: Object.fromEntries(
          codes.map((code) => [code, `${site}/${code}${path}`])
        ),
      },
    }))
  );
}
