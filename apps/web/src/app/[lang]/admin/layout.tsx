import { validateRequest } from "@/lib/auth-next";
import AdminShell from "./AdminShell";

export default async function AdminLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const { user } = await validateRequest();
  // Every page below redirects non-admins on its own; the shell must not leak around that.
  if (!user || user.role !== "admin") return children;

  return <AdminShell lang={lang} email={user.email}>{children}</AdminShell>;
}
