import { validateRequest } from "@/lib/auth-next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WebMCP from "@/components/WebMCP";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "@/i18n/utils";
import { buildAlternates, buildOpenGraph, getSiteUrl, isLang, isProductionHost } from "@/lib/site";
import { buildLodgingSchema, serializeJsonLd } from "@/lib/business";
import { OG_IMAGE } from "@/lib/images";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getTranslations(lang);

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
    // Preview deploys (*.pages.dev) share this code and now carry their own canonicals;
    // keep them out of the index so they never compete with production.
    ...(isProductionHost() ? {} : { robots: { index: false, follow: false } }),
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
  // Without this an unknown first segment (/sitemap.xml, /typo) reaches getTranslations,
  // which throws on an unknown locale and turns every 404 into a 500.
  if (!isLang(lang)) notFound();
  const { user } = await validateRequest();
  const t = getTranslations(lang);

  const lodgingSchema = buildLodgingSchema({
    siteUrl: getSiteUrl(),
    lang,
    name: t('hero.title'),
    description: t('about.p1'),
    imageUrl: OG_IMAGE.url,
  });

  return (
    <html lang={lang}>
      <body className="bg-stone-50 text-stone-900 font-sans min-h-screen flex flex-col">
        {/* Server-rendered on purpose: JSON-LD injected after hydration is invisible
            to crawlers that do not run JS. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(lodgingSchema) }}
        />
        <Navbar lang={lang} user={user} />
        <main className="flex-1">
          {children}
        </main>
        <Footer lang={lang} />
        <WebMCP />
      </body>
    </html>
  );
}
