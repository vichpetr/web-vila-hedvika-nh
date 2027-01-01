import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "@/i18n/utils";
import { buildAlternates, buildOpenGraph, isLang } from "@/lib/site";
import { FORMATTED_ADDRESS, NAP } from "@/lib/business";
import { getContactPhone } from "@/lib/settings";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getTranslations(lang);
  const title = t('privacy.title');
  const description = t('privacy.description');

  return {
    title,
    description,
    alternates: buildAlternates(lang, '/privacy'),
    openGraph: buildOpenGraph({
      lang, path: '/privacy', title, description, locale: t('common.locale'), siteName: t('hero.title'),
    }),
  };
}

export default async function PrivacyPage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getTranslations(lang);
  const controller = `${NAP.name}, ${FORMATTED_ADDRESS}, ${await getContactPhone()}, ${NAP.email}.`;

  const sections = [
    { id: 'controller', title: t('privacy.controllerTitle'), text: `${controller} ${t('privacy.controllerText')}` },
    { id: 'booking', title: t('privacy.bookingTitle'), text: t('privacy.bookingText') },
    { id: 'recipients', title: t('privacy.recipientsTitle'), text: t('privacy.recipientsText') },
    { id: 'analytics', title: t('privacy.analyticsTitle'), text: t('privacy.analyticsText') },
    { id: 'rights', title: t('privacy.rightsTitle'), text: t('privacy.rightsText') },
  ];

  return (
    <section className="bg-white py-12 lg:py-16">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
        <div className="max-w-[72ch]">
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-stone-900 lg:text-5xl">{t('privacy.title')}</h1>
          {sections.map(({ id, title, text }) => (
            <section key={id} id={id} className="mt-10 scroll-mt-24">
              <h2 className="text-2xl font-bold tracking-tight text-stone-900">{title}</h2>
              {text.split('\n').map((paragraph) => (
                <p key={paragraph} className="mt-3 text-lg leading-relaxed text-stone-700">{paragraph}</p>
              ))}
            </section>
          ))}
        </div>
      </div>
    </section>
  );
}
