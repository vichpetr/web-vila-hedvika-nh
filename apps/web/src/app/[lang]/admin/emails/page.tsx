import { validateRequest } from "@/lib/auth-next";
import { redirect } from "next/navigation";
import AdminDashboardHeader from "../AdminDashboardHeader";
import EmailPreviewClient from "./EmailPreviewClient";

export const runtime = "edge";
export const dynamic = "force-dynamic";

export default async function AdminEmailsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
	const { user } = await validateRequest();
	if (!user || user.role !== "admin") {
		return redirect(`/api/auth/login/google`);
	}

	return (
    <div className="py-12 bg-stone-50 min-h-screen">
      <AdminDashboardHeader email={user.email} lang={lang as any} />
      <EmailPreviewClient lang={lang} />
    </div>
	);
}
