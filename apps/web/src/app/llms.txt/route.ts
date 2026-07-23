import { buildLlmsMd } from "@/lib/llms";
import { getContactPhone } from "@/lib/settings";

export const runtime = "edge";

// /llms.txt — agent-readable site summary. Same content the Accept: text/markdown
// negotiation returns (middleware.ts), from one source (lib/llms.ts).
export async function GET() {
  return new Response(buildLlmsMd(await getContactPhone()), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "Vary": "Accept",
    },
  });
}
