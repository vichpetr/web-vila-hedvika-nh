import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
	const user = locals.user;
	if (!user || user.role !== "admin") {
		return new Response(null, { status: 401 });
	}

	const { key, value } = await request.json();

	try {
		await env.DB.prepare("INSERT OR REPLACE INTO settings (key, value) VALUES (?, ?)")
			.bind(key, value)
			.run();
		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
		return new Response(null, { status: 500 });
	}
};
