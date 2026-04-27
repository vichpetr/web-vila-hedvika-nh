import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

export const runtime = "edge";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const body = await request.json();
    const settingsToUpdate = Array.isArray(body) ? body : [body];
    const db = getRuntime().env.DB;

    for (const { key, value } of settingsToUpdate) {
      await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
        .bind(key, value)
        .run();
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update settings API error:', error);
    return new Response(null, { status: 500 });
  }
}
