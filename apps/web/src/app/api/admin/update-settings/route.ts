import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { settingsSchema, encrypt } from "@vila-hedvika/shared";

export const runtime = "edge";

export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const body = await request.json();
    const result = settingsSchema.safeParse(body);
    
    if (!result.success) {
      console.error('Settings validation failed:', result.error.format());
      return Response.json({ 
        message: 'Invalid data', 
        errors: result.error.errors 
      }, { status: 400 });
    }

    const settingsToUpdate = result.data;
    const runtime = getRuntime();
    const db = runtime.env.DB;
    const encryptionKey = runtime.env.FIO_ENCRYPTION_KEY;

    if (db) {
      for (const { key, value } of settingsToUpdate) {
        let finalValue = value;
        
        // Encrypt Fio token if provided
        if (key === 'fio_api_token' && value && encryptionKey) {
          finalValue = await encrypt(value, encryptionKey);
        } else if (key === 'fio_api_token' && !value) {
          // If empty, don't overwrite with empty string if we want to keep existing? 
          // Actually, if it's explicitly sent as empty, we clear it.
          finalValue = "";
        }

        await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
          .bind(key, finalValue)
          .run();
      }
    }

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update settings API error:', error);
    return new Response(null, { status: 500 });
  }
}
