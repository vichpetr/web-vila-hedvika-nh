import { validateRequest } from "@/lib/auth-next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { useTranslations } from "@/i18n/utils";
import { buildAlternates, buildOpenGraph, getSiteUrl, isLang } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = useTranslations(lang);

  return {
    metadataBase: new URL(getSiteUrl()),
    title: {
      template: `%s | ${t('hero.title')}`,
      default: `${t('hero.title')} | ${t('hero.subtitle')}`,
    },
    description: t('about.p1'),
    alternates: buildAlternates(lang),
    openGraph: buildOpenGraph({
      lang,
      title: t('hero.title'),
      description: t('about.p1'),
      locale: t('common.locale'),
      siteName: t('hero.title'),
    }),
    twitter: {
      card: 'summary_large_image',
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
  // Without this an unknown first segment (/sitemap.xml, /typo) reaches useTranslations,
  // which throws on an unknown locale and turns every 404 into a 500.
  if (!isLang(lang)) notFound();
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
