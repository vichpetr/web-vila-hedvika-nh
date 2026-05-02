import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardHeader from "../AdminDashboardHeader";
import AuditClient from "./AuditClient";

export const runtime = "edge";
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
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang={lang as any} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <AuditClient initialLogs={initialLogs as any[]} lang={lang} />
      </div>
    </div>
	);
}
