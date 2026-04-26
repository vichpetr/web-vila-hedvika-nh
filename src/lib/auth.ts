import { Lucia } from "lucia";
import { D1Adapter } from "@lucia-auth/adapter-sqlite"; // Try direct D1 adapter
import { Google } from "arctic";

export function initializeLucia(d1: D1Database) {
	// Use the basic D1 adapter which is often more stable in Vite SSR
	const adapter = new D1Adapter(d1, {
		user: "users",
		session: "sessions"
	});

	return new Lucia(adapter, {
		sessionCookie: {
      name: "auth_session",
			attributes: {
				secure: !import.meta.env.DEV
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

export function initializeGoogle(env: any) {
  return new Google(
    env.GOOGLE_CLIENT_ID,
    env.GOOGLE_CLIENT_SECRET,
    env.GOOGLE_REDIRECT_URI
  );
}

declare module "lucia" {
	interface Register {
		Lucia: ReturnType<typeof initializeLucia>;
		DatabaseUserAttributes: DatabaseUserAttributes;
	}
}

interface DatabaseUserAttributes {
	email: string;
	name: string;
	role: string;
}
