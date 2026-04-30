import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { settingsSchema } from "@vila-hedvika/shared";

export const runtime = "edge";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const body = await request.json();
    const result = settingsSchema.safeParse(body);
    
    if (!result.success) {
      return Response.json({ message: 'Invalid data' }, { status: 400 });
    }

    const settingsToUpdate = result.data;
    const db = getRuntime().env.DB;

    if (db) {
      for (const { key, value } of settingsToUpdate) {
        await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
          .bind(key, value)
          .run();
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update settings API error:', error);
    return new Response(null, { status: 500 });
  }
}
