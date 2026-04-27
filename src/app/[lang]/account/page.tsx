import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AccountClient from "./AccountClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AccountPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
	const { user } = await validateRequest();
	if (!user) {
		return redirect(`/api/auth/login/google`);
	}

  const db = getDB();
  const { results: reservations } = db ? await db.prepare(
    "SELECT * FROM reservations WHERE user_id = ? OR email = ? ORDER BY date_from DESC"
  ).bind(user.id, user.email).all() : { results: [] };

  const { results: allSettings } = db ? await db.prepare("SELECT * FROM settings").all() : { results: [] };
  const settingsMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AccountClient 
          initialReservations={reservations} 
          user={user} 
          lang={lang} 
          settingsMap={settingsMap} 
        />
      </div>
    </div>
	);
}
