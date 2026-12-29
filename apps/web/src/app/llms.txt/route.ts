import { buildLlmsMd } from "@/lib/llms";
import { getContactPhone, getCheckTimes } from "@/lib/settings";

export const dynamic = "force-dynamic";

// /llms.txt — agent-readable site summary. Same content the Accept: text/markdown
// negotiation returns (middleware.ts), from one source (lib/llms.ts).
export async function GET() {
  const [phone, times] = await Promise.all([getContactPhone(), getCheckTimes()]);
  return new Response(buildLlmsMd(phone, times.checkin, times.checkout), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, max-age=3600",
      "Vary": "Accept",
    },
  });
}
