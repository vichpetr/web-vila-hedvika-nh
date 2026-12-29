import { getSiteUrl, isProductionHost } from "@/lib/site";

export const dynamic = "force-dynamic";

// Custom robots.txt route handler (not MetadataRoute) so we can emit a Content-Signal
// directive, which the metadata API can't express. Preserves the prod/preview logic.
export function GET() {
  const site = getSiteUrl();

  // Content signals (contentsignals.org): findable and usable for answering, but not
  // for model training. Owner's preference — change the values here.
  const contentSignal = "Content-Signal: search=yes, ai-input=yes, ai-train=no";

  // Preview deploys must not be crawled at all. The signal is still emitted so a scan
  // of a preview URL reflects what production will say.
  if (!isProductionHost()) {
    const body = ["User-agent: *", contentSignal, "Disallow: /", ""].join("\n");
    return new Response(body, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  const body = [
    "User-agent: *",
    contentSignal,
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
