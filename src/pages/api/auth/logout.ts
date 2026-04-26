import { initializeLucia } from "../../../lib/auth";
import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const POST: APIRoute = async ({ locals, cookies }) => {
	const lucia = initializeLucia(env.DB);
	if (!locals.session) {
		return new Response(null, {
			status: 302,
			headers: {
				Location: "/"
			}
		});
	}

	await lucia.invalidateSession(locals.session.id);

	const sessionCookie = lucia.createBlankSessionCookie();
	cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);

	return new Response(null, {
		status: 302,
		headers: {
			Location: "/"
		}
	});
};
