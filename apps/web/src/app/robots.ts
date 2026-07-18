import type { MetadataRoute } from "next";
import { getSiteUrl, isProductionHost } from "@/lib/site";

export const runtime = "edge";

export default function robots(): MetadataRoute.Robots {
  const site = getSiteUrl();

  // Preview deploys must not be crawled at all.
  if (!isProductionHost()) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }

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
