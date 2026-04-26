import { initializeGoogle, initializeLucia } from "../../../../lib/auth";
import type { APIRoute } from "astro";
import { OAuth2RequestError, decodeIdToken } from "arctic";
import { generateId } from "lucia";
// @ts-ignore
import { env } from 'cloudflare:workers';

export const GET: APIRoute = async (context) => {
  const { url, cookies, redirect } = context;
	const code = url.searchParams.get("code");
	const state = url.searchParams.get("state");
	const storedState = cookies.get("google_oauth_state")?.value ?? null;
	const codeVerifier = cookies.get("google_oauth_code_verifier")?.value ?? null;

	if (!code || !state || !storedState || state !== storedState || !codeVerifier) {
    console.error("AUTH ERROR: Invalid state or code", { 
      hasCode: !!code, 
      hasState: !!state, 
      hasStoredState: !!storedState, 
      stateMatch: state === storedState,
      hasCodeVerifier: !!codeVerifier 
    });
		return new Response("Invalid state or code", { status: 400 });
	}

	try {
		const google = initializeGoogle(env);
		const tokensResult = await google.validateAuthorizationCode(code, codeVerifier);
    
    // Arctic v3 often nests the actual tokens in a 'data' property
    const tokens = (tokensResult as any).data || tokensResult;
    console.log("Tokens unwrapped keys:", Object.keys(tokens));

		const idToken = tokens.idToken || tokens.id_token || (tokensResult as any).idToken;
		const accessToken = tokens.accessToken || tokens.access_token || (tokensResult as any).accessToken;

    console.log("Extracted ID Token:", idToken ? "Exists" : "MISSING");
    console.log("Extracted Access Token:", accessToken ? "Exists" : "MISSING");

		if (!idToken) {
			throw new Error("No ID token found in Google response");
		}

		let googleUser: any;
		try {
			googleUser = decodeIdToken(idToken);
		} catch (decodeError) {
      console.warn("Could not decode ID token, trying userinfo endpoint", { hasAccessToken: !!accessToken });
			if (!accessToken) throw new Error("Invalid ID token and no access token available");
      
      // Ensure accessToken is a pure string
      const tokenValue = typeof accessToken === 'string' ? accessToken : String(accessToken);
      if (tokenValue === "undefined" || tokenValue === "[object Object]") {
        throw new Error("Access token is not a valid string: " + tokenValue);
      }

			const res = await fetch("https://www.googleapis.com/oauth2/v3/userinfo", {
				headers: { "Authorization": `Bearer ${tokenValue}` }
			});
			googleUser = await res.json();
		}

		if (!googleUser || !googleUser.email) {
			throw new Error("Could not retrieve user email from Google");
		}

	console.log("Authenticated Google User:", googleUser.email);

		const db = env.DB;
		const lucia = initializeLucia(db);
		const googleId = googleUser.sub || googleUser.id;
		const existingUser = await db.prepare("SELECT * FROM users WHERE google_id = ?").bind(googleId).first() as any;

		if (existingUser) {
		console.log("Existing user found, creating session for:", existingUser.email);
			const session = await lucia.createSession(existingUser.id, {});
			const sessionCookie = lucia.createSessionCookie(session.id);

		console.log("Setting session cookie:", sessionCookie.name, {
		value: sessionCookie.value.substring(0, 10) + "...",
		attributes: sessionCookie.attributes
		});

			cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);
			return redirect("/admin");
		}

		console.log("Creating new user for:", googleUser.email);
		const userId = generateId(15);
		await db.prepare("INSERT INTO users (id, google_id, email, name, role) VALUES (?, ?, ?, ?, ?)")
			.bind(userId, googleId, googleUser.email, googleUser.name || '', 'admin').run();

		const session = await lucia.createSession(userId, {});
		const sessionCookie = lucia.createSessionCookie(session.id);

		console.log("Setting session cookie for new user:", sessionCookie.name, {
		value: sessionCookie.value.substring(0, 10) + "...",
		attributes: sessionCookie.attributes
		});

		cookies.set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);

		return redirect("/admin");
	} catch (e) {
		console.error("AUTH ERROR:", e);
		return new Response(JSON.stringify({ 
			error: "Auth Error", 
			detail: e instanceof Error ? e.message : String(e) 
		}), { status: 500 });
	}
};
