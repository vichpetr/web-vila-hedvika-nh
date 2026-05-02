import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardHeader from "../AdminDashboardHeader";
import SettingsClient from "./SettingsClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function SettingsPage({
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
  let settingsMap: Record<string, string> = {};
  
  if (db) {
    const { results: allSettings } = await db.prepare("SELECT * FROM settings").all();
    settingsMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));
  }

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang={lang as any} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <SettingsClient settingsMap={settingsMap} lang={lang} />
      </div>
    </div>
	);
}
