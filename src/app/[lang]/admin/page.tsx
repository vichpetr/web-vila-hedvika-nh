import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardClient from "./AdminDashboardClient";
import AdminDashboardHeader from "./AdminDashboardHeader";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AdminPage() {
	const { user } = await validateRequest();
	if (!user || user.role !== "admin") {
		return redirect("/api/auth/login/google");
	}

  const db = getDB();
  const { results: reservations } = await db.prepare(
    "SELECT * FROM reservations ORDER BY created_at DESC"
  ).all();

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang="cs" />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AdminDashboardClient initialReservations={reservations} lang="cs" />
      </div>
    </div>
	);
}
