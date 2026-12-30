import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const db = getRuntime().env.DB;
    if (!db) return Response.json([]);

    const { results } = await db.prepare(`
      SELECT 
        p.*, 
        r.first_name, 
        r.last_name,
        r.variable_symbol as res_vs
      FROM payments p
      LEFT JOIN reservations r ON p.reservation_id = r.id
      ORDER BY p.date DESC, p.created_at DESC
      LIMIT 100
    `).all();

    return Response.json(results);
  } catch (error) {
    console.error('Payments API error:', error);
    return new Response(null, { status: 500 });
  }
}
