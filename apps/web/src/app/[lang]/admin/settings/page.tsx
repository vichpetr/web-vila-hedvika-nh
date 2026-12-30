import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminHeading from "../AdminHeading";
import { getTranslations } from "@/i18n/utils";
import SettingsClient from "./SettingsClient";

export const dynamic = "force-dynamic";

export default async function SettingsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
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
    <>
      <AdminHeading title={t('admin.nav.settings')} />
      <SettingsClient settingsMap={settingsMap} lang={lang} />
    </>
	);
}
