import { validateRequest } from "@/lib/auth-next";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import WebMCP from "@/components/WebMCP";
import Analytics from "@/components/Analytics";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "@/i18n/utils";
import { buildAlternates, buildOpenGraph, getSiteUrl, isLang, isProductionHost } from "@/lib/site";
import { buildLodgingSchema, serializeJsonLd } from "@/lib/business";
import { getContactPhone, getCheckTimes, getPricing, getAggregateRating, getColorScheme } from "@/lib/settings";
import Toaster from "@/components/Toaster";
import { OG_IMAGE } from "@/lib/images";
import { schemeVars } from "@vila-hedvika/shared/color-schemes";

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
      default: t('home.metaTitle'),
    },
    description: t('home.metaDescription'),
    alternates: buildAlternates(lang),
    openGraph: buildOpenGraph({
      lang,
      title: t('home.metaTitle'),
      description: t('home.metaDescription'),
      locale: t('common.locale'),
      siteName: t('hero.title'),
    }),
    twitter: {
      card: 'summary_large_image',
    },
    // Preview deploys (*.workers.dev) share this code and now carry their own canonicals;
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
  const contactPhone = await getContactPhone();
  const { checkin: checkinTime, checkout: checkoutTime } = await getCheckTimes();
  const [pricing, aggregateRating, scheme] = await Promise.all([
    getPricing(),
    getAggregateRating(),
    getColorScheme(),
  ]);

  const lodgingSchema = buildLodgingSchema({
    siteUrl: getSiteUrl(),
    lang,
    name: t('hero.title'),
    description: t('about.p1'),
    imageUrl: OG_IMAGE.url,
    phone: contactPhone,
    checkinTime,
    checkoutTime,
    priceRange: pricing?.priceRange ?? null,
    nightlyPrice: pricing?.nightlyPrice ?? null,
    aggregateRating,
  });

  return (
    <html lang={lang} style={schemeVars(scheme)}>
      <body className="bg-white text-stone-900 font-sans min-h-screen flex flex-col">
        {/* Server-rendered on purpose: JSON-LD injected after hydration is invisible
            to crawlers that do not run JS. */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(lodgingSchema) }}
        />
        {/* Agent discovery mirrored as HTML links, for agents that parse the document
            instead of reading the Link response header (next.config.ts). */}
        <link rel="service-doc" href="/llms.txt" type="text/markdown" />
        <link rel="api-catalog" href="/.well-known/api-catalog" />
        <link rel="agent-card" href="/.well-known/agent-card.json" />
        <link rel="mcp-server" href="/.well-known/mcp/server-card.json" />
        <Navbar lang={lang} user={user} />
        <main className="flex-1">
          {children}
        </main>
        <Footer lang={lang} phone={contactPhone} />
        <Toaster />
        <WebMCP />
        <Analytics lang={lang} />
      </body>
    </html>
  );
}
