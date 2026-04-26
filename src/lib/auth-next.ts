import { Lucia } from "lucia";
import { D1Adapter } from "@lucia-auth/adapter-sqlite";
import { cookies } from "next/headers";
import { cache } from "react";
import { getDB } from "./cloudflare";

export function initializeLucia(d1: D1Database) {
	const adapter = new D1Adapter(d1, {
		user: "users",
		session: "sessions"
	});

	return new Lucia(adapter, {
		sessionCookie: {
      name: "auth_session",
			attributes: {
				secure: process.env.NODE_ENV === "production"
			}
		},
		getUserAttributes: (attributes: any) => {
			return {
				email: attributes.email,
				name: attributes.name,
				role: attributes.role
			};
		}
	});
}

export const validateRequest = cache(async () => {
  const db = getDB();
  const lucia = initializeLucia(db);
	const sessionId = (await cookies()).get(lucia.sessionCookieName)?.value ?? null;
	if (!sessionId) {
		return {
			user: null,
			session: null
		};
	}

	const result = await lucia.validateSession(sessionId);
	// next.js throws when you attempt to set cookie when rendering page
	try {
		if (result.session && result.session.fresh) {
			const sessionCookie = lucia.createSessionCookie(result.session.id);
			(await cookies()).set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
		}
		if (!result.session) {
			const sessionCookie = lucia.createBlankSessionCookie();
			(await cookies()).set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
		}
	} catch {}
	return result;
});
