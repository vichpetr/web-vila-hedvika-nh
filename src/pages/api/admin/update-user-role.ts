import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ request, locals }) => {
	const currentUser = locals.user;
  // Security check: only admin can promote others
	if (!currentUser || currentUser.role !== "admin") {
		return new Response(null, { status: 401 });
	}

	const { userId, role } = await request.json();

  if (userId === currentUser.id && role !== 'admin') {
    return new Response(JSON.stringify({ error: "Cannot demote yourself" }), { status: 400 });
  }

	try {
		await env.DB.prepare("UPDATE users SET role = ? WHERE id = ?")
			.bind(role, userId)
			.run();
		return new Response(JSON.stringify({ success: true }), { status: 200 });
	} catch (e) {
		return new Response(null, { status: 500 });
	}
};