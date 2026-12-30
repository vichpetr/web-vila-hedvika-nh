import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import { getPaymentDueDays } from "@/lib/settings";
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

  const freeCancelDays = await getPaymentDueDays();

  return (
    <>
      <AdminHeading title={t('admin.tabs.myReservations')} />
      <AccountClient 
        initialReservations={reservations} 
        user={user} 
        lang={lang} 
        freeCancelDays={freeCancelDays}
        hideHeader={true}
      />
    </>
  );
}
