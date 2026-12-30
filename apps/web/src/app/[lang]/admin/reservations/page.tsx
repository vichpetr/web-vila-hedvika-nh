import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import AdminDashboardClient from "../AdminDashboardClient";
import { loadReservations } from "../loadReservations";

export const dynamic = "force-dynamic";

export default async function AdminReservationsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const { user } = await validateRequest();
  if (!user || user.role !== "admin") {
    return redirect(`/api/auth/login/google`);
  }

  return <AdminDashboardClient {...(await loadReservations())} lang={lang} view="list" />;
}
