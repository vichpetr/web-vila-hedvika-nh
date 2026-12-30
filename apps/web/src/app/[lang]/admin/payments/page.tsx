import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import PaymentsClient from "./PaymentsClient";

export const dynamic = "force-dynamic";

export default async function AdminPaymentsPage({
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
  const { results: initialPayments } = db ? await db.prepare(`
    SELECT 
      p.*, 
      r.first_name, 
      r.last_name,
      r.variable_symbol as res_vs
    FROM payments p
    LEFT JOIN reservations r ON p.reservation_id = r.id
    ORDER BY p.date DESC, p.created_at DESC
    LIMIT 100
  `).all() : { results: [] };

	return (
    <PaymentsClient initialPayments={initialPayments} lang={lang} />
	);
}
