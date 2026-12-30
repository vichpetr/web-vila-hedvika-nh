import { generateState, generateCodeVerifier } from "arctic";
import { initializeGoogle } from "@/lib/auth";
import { cookies } from "next/headers";
import { getRuntime } from "@/lib/cloudflare";
import { withPreviewHost } from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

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
	const { PREVIEW_ORIGIN } = runtime.env;
	const state = PREVIEW_ORIGIN ? withPreviewHost(generateState(), PREVIEW_ORIGIN) : generateState();
	const codeVerifier = generateCodeVerifier();
  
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
