import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
	const user = locals.user;
	if (!user || user.role !== "admin") {
		return new Response(null, { status: 401 });
	}

	const { id, status } = await request.json();

	try {
		await env.DB.prepare("UPDATE reservations SET status = ? WHERE id = ?")
			.bind(status, id)
			.run();
		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
		return new Response(null, { status: 500 });
	}
};
