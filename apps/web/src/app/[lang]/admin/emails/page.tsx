import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import AdminHeading from "../AdminHeading";
import { getTranslations } from "@/i18n/utils";
import EmailPreviewClient from "./EmailPreviewClient";

export const dynamic = "force-dynamic";

export default async function AdminEmailsPage({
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

	return (
    <>
      <AdminHeading title={t('admin.tabs.emails')} />
      <EmailPreviewClient lang={lang} />
    </>
	);
}
