import { validateRequest } from "@/lib/auth-next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const runtime = "edge";

export default async function LocaleLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const { user } = await validateRequest();

  return (
    <>
      <Navbar lang={lang} user={user} />
      <main>
        {children}
      </main>
      <Footer lang={lang} />
    </>
  );
}
