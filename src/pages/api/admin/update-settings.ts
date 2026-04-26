import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
	const user = locals.user;
	if (!user || user.role !== "admin") {
		return new Response(null, { status: 401 });
	}

	const body = await request.json();
  const settingsToUpdate = Array.isArray(body) ? body : [body];

	try {
    const db = env.DB;
    for (const { key, value } of settingsToUpdate) {
      await db.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
        .bind(key, value)
        .run();
    }
		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
    console.error("Update settings error:", e);
		return new Response(null, { status: 500 });
	}
};
