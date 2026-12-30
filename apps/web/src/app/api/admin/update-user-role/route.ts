import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { user: currentUser } = await validateRequest();
    if (!currentUser || currentUser.role !== 'admin') return new Response(null, { status: 401 });

    const { userId, role } = await request.json() as any;
    if (userId === currentUser.id && role !== 'admin') {
      return Response.json({ error: "Cannot demote yourself" }, { status: 400 });
    }

    const db = getRuntime().env.DB;
    await db.prepare("UPDATE users SET role = ? WHERE id = ?").bind(role, userId).run();

    return Response.json({ success: true });
  } catch (error) {
    console.error('Update user role API error:', error);
    return new Response(null, { status: 500 });
  }
}
