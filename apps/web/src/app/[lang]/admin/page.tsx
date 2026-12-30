import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardClient from "./AdminDashboardClient";
import { loadReservations } from "./loadReservations";

export const dynamic = "force-dynamic";

export default async function AdminPage({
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
  const data = await loadReservations();
  // Recent incoming payments only: older unmatched ones are transfers nobody will pair any more.
  const { results: unmatchedPayments } = db ? await db.prepare(`
    SELECT id, amount, date FROM payments
    WHERE reservation_id IS NULL AND amount > 0 AND substr(date, 1, 10) >= date('now', '-30 days')
    ORDER BY date DESC LIMIT 3
  `).all() : { results: [] };

  return <AdminDashboardClient {...data} lang={lang} view="overview" unmatchedPayments={unmatchedPayments as any[]} />;
}
