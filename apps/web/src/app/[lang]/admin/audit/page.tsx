import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AuditClient from "./AuditClient";

export const dynamic = "force-dynamic";

export default async function AdminAuditPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
	const { user } = await validateRequest();
	if (!user || user.role !== "admin") {
		return redirect(`/api/auth/login/google`);
	}

  const db = getDB();
  const { results: initialLogs } = db ? await db.prepare(`
    SELECT * FROM audit_logs
    ORDER BY created_at DESC
    LIMIT 200
  `).all() : { results: [] };

	return (
    <AuditClient initialLogs={initialLogs as any[]} lang={lang} />
	);
}
