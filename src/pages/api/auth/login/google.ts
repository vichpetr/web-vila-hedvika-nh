import { generateState, generateCodeVerifier } from "arctic";
import { initializeGoogle } from "../../../../lib/auth";
import type { APIRoute } from "astro";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const GET: APIRoute = async (context) => {
  const { cookies } = context;
	const google = initializeGoogle(env);
	const state = generateState();
	const codeVerifier = generateCodeVerifier();
	// @ts-ignore - Arctic v3 uses an array of scopes as the 3rd argument for many providers
	const url = await google.createAuthorizationURL(state, codeVerifier, ["openid", "profile", "email"]);

  const isDev = import.meta.env.DEV;

	cookies.set("google_oauth_state", state, {
		path: "/",
		secure: !isDev,
		httpOnly: true,
		maxAge: 60 * 10,
		sameSite: "lax"
	});

	cookies.set("google_oauth_code_verifier", codeVerifier, {
		path: "/",
		secure: !isDev,
		httpOnly: true,
		maxAge: 60 * 10,
		sameSite: "lax"
	});

	return new Response(null, {
		status: 302,
		headers: {
			Location: url.toString()
		}
	});
};
