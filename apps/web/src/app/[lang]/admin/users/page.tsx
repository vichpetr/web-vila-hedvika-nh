import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminHeading from "../AdminHeading";
import { getTranslations } from "@/i18n/utils";
import UsersClient from "./UsersClient";

export const dynamic = "force-dynamic";

export default async function UsersPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
	const { user: currentUser } = await validateRequest();
	if (!currentUser || currentUser.role !== "admin") {
		return redirect(`/api/auth/login/google`);
	}

  const db = getDB();
  const { results: users } = db ? await db.prepare("SELECT * FROM users").all() : { results: [] };

	return (
    <>
      <AdminHeading title={t('admin.users.title')} />
      <UsersClient users={users} currentUserId={currentUser.id} lang={lang} />
    </>
	);
}
