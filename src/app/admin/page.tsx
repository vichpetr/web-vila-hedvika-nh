import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import MainLayout from "@/app/[lang]/layout"; // Reusing the locale layout logic
import Link from "next/link";
import AdminDashboardClient from "./AdminDashboardClient";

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
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-stone-900">Administrace</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-stone-600">Přihlášen jako: <strong>{user.email}</strong></span>
            <form method="POST" action="/api/auth/logout">
              <button className="bg-stone-200 hover:bg-stone-300 text-stone-700 px-4 py-2 rounded-md text-sm transition-colors">Odhlásit</button>
            </form>
          </div>
        </div>

        {/* Admin Tabs */}
        <div className="flex space-x-1 bg-stone-200/50 p-1 rounded-xl mb-8 w-fit overflow-x-auto">
          <Link href="/admin" className="bg-white text-stone-900 px-6 py-2 rounded-lg text-sm font-bold shadow-sm">
            Rezervace
          </Link>
          <Link href="/admin/settings" className="text-stone-600 hover:text-stone-900 px-6 py-2 rounded-lg text-sm font-medium transition-all">
            Nastavení systému
          </Link>
          <Link href="/admin/users" className="text-stone-600 hover:text-stone-900 px-6 py-2 rounded-lg text-sm font-medium transition-all">
            Uživatelé
          </Link>
          <Link href="/admin/reports" className="text-stone-600 hover:text-stone-900 px-6 py-2 rounded-lg text-sm font-medium transition-all">
            Reporty
          </Link>
        </div>

        <AdminDashboardClient initialReservations={reservations} />
      </div>
    </div>
	);
}
