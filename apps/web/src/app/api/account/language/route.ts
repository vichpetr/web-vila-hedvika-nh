import { getDB } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";
import { isLang } from "@/lib/site";

export const dynamic = "force-dynamic";

/** Language of e-mails for the signed-in guest; an empty value means "as in the reservation". */
export async function POST(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user) return new Response(null, { status: 401 });

    const { lang } = await request.json() as { lang?: string };
    if (lang && !isLang(lang)) return new Response(null, { status: 400 });

    await getDB().prepare("UPDATE users SET lang = ? WHERE id = ?").bind(lang || null, user.id).run();
    return Response.json({ success: true });
  } catch (error) {
    console.error('Account language API error:', error);
    return new Response(null, { status: 500 });
  }
}
