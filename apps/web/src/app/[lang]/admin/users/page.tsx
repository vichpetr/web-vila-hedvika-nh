import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import { getDB } from "@/lib/cloudflare";
import AdminDashboardHeader from "../AdminDashboardHeader";
import UsersClient from "./UsersClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function UsersPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
	const { user: currentUser } = await validateRequest();
	if (!currentUser || currentUser.role !== "admin") {
		return redirect(`/api/auth/login/google`);
	}

  const db = getDB();
  const { results: users } = db ? await db.prepare("SELECT * FROM users").all() : { results: [] };

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={currentUser.email} lang={lang as any} />
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <UsersClient users={users} currentUserId={currentUser.id} lang={lang} />
      </div>
    </div>
	);
}
