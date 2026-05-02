import { validateRequest } from "@/lib/auth-next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { Metadata } from "next";
import { useTranslations } from "@/i18n/utils";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = useTranslations(lang as any);

  return {
    title: {
      template: `%s | ${t('hero.title')}`,
      default: `${t('hero.title')} | ${t('hero.subtitle')}`,
    },
    description: t('about.p1'),
    alternates: {
      canonical: `/${lang}`,
      languages: {
        'cs': '/cs',
        'en': '/en',
      },
    },
    openGraph: {
      title: t('hero.title'),
      description: t('about.p1'),
      locale: t('common.locale').replace('-', '_'),
      type: 'website',
      siteName: t('hero.title'),
    },
  };
}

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
    <html lang={lang}>
      <body className="bg-stone-50 text-stone-900 font-sans min-h-screen flex flex-col">
        <Navbar lang={lang} user={user} />
        <main className="flex-1">
          {children}
        </main>
        <Footer lang={lang} />
      </body>
    </html>
  );
}
