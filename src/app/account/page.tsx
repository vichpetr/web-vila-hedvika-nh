import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import Link from "next/link";
import AccountClient from "./AccountClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AccountPage() {
	const { user } = await validateRequest();
	if (!user) {
		return redirect("/api/auth/login/google");
	}

  const db = getDB();
  const { results: cancellationSettings } = await db.prepare("SELECT value FROM settings WHERE key = 'cancellation_fee_days'").all();
  const cancellationFeeDays = parseInt(cancellationSettings[0]?.value || "14");

  const { results: reservations } = await db.prepare(
    "SELECT * FROM reservations WHERE user_id = ? OR email = ? ORDER BY date_from DESC"
  ).bind(user.id, user.email).all();

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center mb-8">
          <h1 className="text-3xl font-bold text-stone-900">Moje rezervace</h1>
          <div className="flex items-center gap-4">
            <span className="text-sm text-stone-600">Přihlášen jako: <strong>{user.email}</strong></span>
            <form method="POST" action="/api/auth/logout">
              <button className="bg-stone-200 hover:bg-stone-300 text-stone-700 px-4 py-2 rounded-md text-sm transition-colors">Odhlásit</button>
            </form>
          </div>
        </div>

        <AccountClient 
          initialReservations={reservations} 
          cancellationFeeDays={cancellationFeeDays} 
        />
      </div>
    </div>
	);
}
