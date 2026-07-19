import { LLMS_MD } from "@/lib/llms";

export const runtime = "edge";

// /llms.txt — agent-readable site summary. Same content the Accept: text/markdown
// negotiation returns (middleware.ts), from one source (lib/llms.ts).
export function GET() {
  return new Response(LLMS_MD, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "Vary": "Accept",
    },
  });
}
