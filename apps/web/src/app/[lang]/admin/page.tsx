import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import { parseDaysSetting, DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL } from "@vila-hedvika/shared";
import AdminDashboardClient from "./AdminDashboardClient";
import AdminDashboardHeader from "./AdminDashboardHeader";

export const runtime = "edge";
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
  const { results: reservations } = db ? await db.prepare(
    "SELECT * FROM reservations ORDER BY created_at DESC"
  ).all() : { results: [] };

  // Needed to show, per unpaid reservation, when its reminder / auto-cancel falls due.
  // The deadline is arrival − this many days; keep the tooltip in sync with the cron.
  const dueRow = db ? await db.prepare(
    "SELECT value FROM settings WHERE key = 'payment_due_days_before_arrival'"
  ).first() as { value: string } | null : null;
  const paymentDueDays = parseDaysSetting(dueRow?.value, DEFAULT_PAYMENT_DUE_DAYS_BEFORE_ARRIVAL);

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang={lang as any} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <AdminDashboardClient initialReservations={reservations} lang={lang} paymentDueDays={paymentDueDays} />
      </div>
    </div>
	);
}
