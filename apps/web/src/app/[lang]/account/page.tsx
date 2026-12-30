import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import { getPaymentDueDays } from "@/lib/settings";
import AccountClient from "./AccountClient";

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
    "SELECT * FROM reservations WHERE email = ? ORDER BY date_from DESC"
  ).bind(user.email).all() : { results: [] };

  const freeCancelDays = await getPaymentDueDays();
  const profile = db ? await db.prepare("SELECT lang FROM users WHERE id = ?").bind(user.id).first() as { lang: string | null } | null : null;

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <AccountClient 
          initialReservations={reservations} 
          user={user} 
          lang={lang} 
          freeCancelDays={freeCancelDays}
          emailLang={profile?.lang ?? null}
        />
      </div>
    </div>
	);
}
