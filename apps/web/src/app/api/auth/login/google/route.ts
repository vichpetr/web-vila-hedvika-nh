import { generateState, generateCodeVerifier } from "arctic";
import { initializeGoogle } from "@/lib/auth";
import { cookies } from "next/headers";
import { getRuntime } from "@/lib/cloudflare";

export const runtime = "edge";

export async function GET() {
  const runtime = getRuntime();
  
  // Debug logging for environment variables
  console.log("Login: Environment Check", {
    hasClientId: !!runtime.env.GOOGLE_CLIENT_ID,
    hasClientSecret: !!runtime.env.GOOGLE_CLIENT_SECRET,
    hasRedirectUri: !!runtime.env.GOOGLE_REDIRECT_URI,
    redirectUriValue: runtime.env.GOOGLE_REDIRECT_URI
  });

	const google = initializeGoogle(runtime.env);
	const state = generateState();
	const codeVerifier = generateCodeVerifier();
  
	// @ts-ignore - Arctic v3 uses an array of scopes
	const url = await google.createAuthorizationURL(state, codeVerifier, ["openid", "profile", "email"]);

  const isDev = process.env.NODE_ENV === "development";
  const cookieStore = await cookies();

	cookieStore.set("google_oauth_state", state, {
		path: "/",
		secure: !isDev,
		httpOnly: true,
		maxAge: 60 * 10,
		sameSite: "lax"
	});

	cookieStore.set("google_oauth_code_verifier", codeVerifier, {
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
}
