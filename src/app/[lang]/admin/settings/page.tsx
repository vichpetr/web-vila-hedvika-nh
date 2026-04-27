import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardHeader from "../AdminDashboardHeader";
import SettingsClient from "./SettingsClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
	const { user } = await validateRequest();
	if (!user || user.role !== "admin") {
		return redirect("/api/auth/login/google");
	}

  const db = getDB();
  const { results: allSettings } = await db.prepare("SELECT * FROM settings").all();
  const settingsMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang="cs" />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <SettingsClient settingsMap={settingsMap} lang="cs" />
      </div>
    </div>
	);
}
