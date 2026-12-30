import { getRuntime } from "@/lib/cloudflare";
import { validateRequest } from "@/lib/auth-next";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const { user } = await validateRequest();
    if (!user || user.role !== 'admin') return new Response(null, { status: 401 });

    const url = new URL(request.url);
    const type = url.searchParams.get('type');
    const date = url.searchParams.get('date');

    const db = getRuntime().env.DB;
    if (!db) return Response.json([]);

    let query = "SELECT * FROM audit_logs";
    const conditions: string[] = [];
    const params: any[] = [];

    if (type && type !== 'all') {
      conditions.push("type = ?");
      params.push(type);
    }

    if (date) {
      conditions.push("created_at LIKE ?");
      params.push(`${date}%`);
    }

    if (conditions.length > 0) {
      query += " WHERE " + conditions.join(" AND ");
    }

    query += " ORDER BY created_at DESC LIMIT 200";

    const { results } = await db.prepare(query).bind(...params).all();

    return Response.json(results);
  } catch (error) {
    console.error('Audit API error:', error);
    return new Response(null, { status: 500 });
  }
}
