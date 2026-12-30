import { initializeLucia, validateRequest } from "@/lib/auth-next";
import { cookies } from "next/headers";
import { getRuntime } from "@/lib/cloudflare";

export const dynamic = "force-dynamic";

export async function POST() {
	const { session } = await validateRequest();
	if (!session) {
		return new Response(null, {
			status: 302,
			headers: { Location: "/" }
		});
	}

  const db = getRuntime().env.DB;
  const lucia = initializeLucia(db);
	await lucia.invalidateSession(session.id);

	const sessionCookie = lucia.createBlankSessionCookie();
	(await cookies()).set(sessionCookie.name, sessionCookie.value, sessionCookie.attributes);

	return new Response(null, {
		status: 302,
		headers: { Location: "/" }
	});
}
