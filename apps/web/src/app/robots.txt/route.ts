import { getSiteUrl, isProductionHost } from "@/lib/site";

export const runtime = "edge";

// Custom robots.txt route handler (not MetadataRoute) so we can emit a Content-Signal
// directive, which the metadata API can't express. Preserves the prod/preview logic.
export function GET() {
  const site = getSiteUrl();

  // Preview deploys must not be crawled at all.
  if (!isProductionHost()) {
    const body = `User-agent: *\nDisallow: /\n`;
    return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  // Content signals (contentsignals.org): let it be found and used to answer, but not
  // used for model training. Owner's preference — flip any value here to change it.
  const body = [
    "User-agent: *",
    "Content-Signal: search=yes, ai-input=yes, ai-train=no",
    "Allow: /",
    "Disallow: /api/",
    "Disallow: /*/admin",
    "Disallow: /*/account",
    "",
    `Sitemap: ${site}/sitemap.xml`,
    `Host: ${site}`,
    "",
  ].join("\n");

  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
    },
  });
}
