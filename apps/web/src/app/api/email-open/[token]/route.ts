import { getDB } from "@/lib/cloudflare";
import { recordEmailOpen } from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

/** Transparent 1x1 GIF. */
const PIXEL = Uint8Array.from(atob("R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7"), (c) => c.charCodeAt(0));

/** The image in e-mails to guests who agreed to tracking. Always answers with the image. */
export async function GET(_request: Request, { params }: { params: Promise<{ token: string }> }) {
  try {
    const { token } = await params;
    const db = getDB();
    if (db) await recordEmailOpen(db, token);
  } catch (error) {
    console.error("Email open tracking error:", error);
  }
  return new Response(PIXEL, { headers: { "Content-Type": "image/gif", "Cache-Control": "no-store" } });
}
