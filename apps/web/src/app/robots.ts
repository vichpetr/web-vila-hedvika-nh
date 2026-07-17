import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/site";

export const runtime = "edge";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();

  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // Real paths are locale-prefixed (/cs/admin), so bare /admin never matched.
      disallow: ["/api/", "/*/admin", "/*/account"],
    },
    sitemap: `${site}/sitemap.xml`,
    host: site,
  };
}
