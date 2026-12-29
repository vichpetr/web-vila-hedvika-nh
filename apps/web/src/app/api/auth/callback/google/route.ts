import { initializeGoogle, initializeLucia } from "@/lib/auth";
import { OAuth2RequestError, decodeIdToken } from "arctic";
import { generateId } from "lucia";
import { cookies } from "next/headers";
import { getRuntime } from "@/lib/cloudflare";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const url = new URL(request.url);
	const code = url.searchParams.get("code");
	const state = url.searchParams.get("state");
  
  const cookieStore = await cookies();
	const storedState = cookieStore.get("google_oauth_state")?.value ?? null;
	const codeVerifier = cookieStore.get("google_oauth_code_verifier")?.value ?? null;

  const runtimeEnv = getRuntime();
  const db = runtimeEnv.env.DB;

  if (!db) {
    console.error("AUTH ERROR: D1 Database binding 'DB' not found.");
    return new Response(JSON.stringify({ 
      error: "Configuration Error", 
      detail: "Database binding not found. If you are developing locally, ensure you are accessing the site via Wrangler (usually http://localhost:8788) and NOT via the standard Next.js port 3000."
    }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }

	if (!code || !state || !storedState || state !== storedState || !codeVerifier) {
    console.error("AUTH ERROR: Invalid state or code");
		return new Response("Invalid state or code", { status: 400 });
	}

	try {
    // Debug logging for environment variables
    console.log("Callback: Environment Check", {
      hasClientId: !!runtimeEnv.env.GOOGLE_CLIENT_ID,
      hasClientSecret: !!runtimeEnv.env.GOOGLE_CLIENT_SECRET,
      hasRedirectUri: !!runtimeEnv.env.GOOGLE_REDIRECT_URI,
      redirectUriValue: runtimeEnv.env.GOOGLE_REDIRECT_URI
    });

		const google = initializeGoogle(runtimeEnv.env);
		const tokensResult = await google.validateAuthorizationCode(code, codeVerifier);
    
    const tokens = (tokensResult as any).data || tokensResult;
		const idToken = tokens.idToken || tokens.id_token || (tokensResult as any).idToken;
		const accessToken = tokens.accessToken || tokens.access_token || (tokensResult as any).accessToken;

		if (!idToken) {
			throw new Error("No ID token found in Google response");
		}

		let googleUser: any;
		try {
			googleUser = decodeIdToken(idToken);
		} catch (decodeError) {
			if (!accessToken) throw new Error("Invalid ID token and no access token available");
			const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
				headers: { "Authorization": `Bearer ${accessToken}` }
			});
			googleUser = await res.json();
		}

		if (!googleUser || !googleUser.email) {
			throw new Error("Could not retrieve user email from Google");
		}

    if (!db) {
      throw new Error("Database binding disappeared during callback execution.");
    }

		const lucia = initializeLucia(db);
		const googleId = googleUser.sub || googleUser.id;
		const existingUser = await db.prepare("SELECT * FROM users WHERE google_id = ?").bind(googleId).first() as any;

		if (existingUser) {
			const session = await lucia.createSession(existingUser.id, {});
			const sessionCookie = lucia.createSessionCookie(session.id);
			cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
      
      // Smart redirect: Admins to dashboard, users to account page (default to /cs)
      const destination = existingUser.role === 'admin' ? "/cs/admin" : "/cs/account";
			return new Response(null, {
        status: 302,
        headers: { Location: destination }
      });
		}

		const userId = generateId(15);
		await db.prepare("INSERT INTO users (id, google_id, email, name, role) VALUES (?, ?, ?, ?, ?)")
			.bind(userId, googleId, googleUser.email, googleUser.name || '', 'user').run();

		const session = await lucia.createSession(userId, {});
		const sessionCookie = lucia.createSessionCookie(session.id);
		cookieStore.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);

		return new Response(null, {
      status: 302,
      headers: { Location: "/cs/account" } // New users go to their account page
    });
	} catch (e) {
		console.error("AUTH ERROR:", e);
		return new Response(JSON.stringify({ 
			error: "Auth Error", 
			detail: e instanceof Error ? e.message : String(e) 
		}), { status: 500, headers: { 'Content-Type': 'application/json' } });
	}
}
