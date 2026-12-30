import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AccountClient from "../../account/AccountClient";
import AdminHeading from "../AdminHeading";
import { getTranslations } from "@/i18n/utils";

export const dynamic = "force-dynamic";

export default async function AdminMyReservationsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
  const { user } = await validateRequest();
  
  if (!user || user.role !== 'admin') {
    return redirect(`/${lang}`);
  }

  const db = getDB();
  const { results: reservations } = db ? await db.prepare(
    "SELECT * FROM reservations WHERE email = ? ORDER BY date_from DESC"
  ).bind(user.email).all() : { results: [] };

  const { results: allSettings } = db ? await db.prepare("SELECT * FROM settings").all() : { results: [] };
  const settingsMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));

  return (
    <>
      <AdminHeading title={t('admin.tabs.myReservations')} />
      <AccountClient 
        initialReservations={reservations} 
        user={user} 
        lang={lang} 
        settingsMap={settingsMap} 
        hideHeader={true}
      />
    </>
  );
}
