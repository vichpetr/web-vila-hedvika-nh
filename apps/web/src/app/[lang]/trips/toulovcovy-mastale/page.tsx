import { getTranslations } from "@/i18n/utils";
import Link from "next/link";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { buildAlternates, buildOpenGraph, isLang } from "@/lib/site";

export const dynamic = "force-dynamic";

const PATH = "/trips/toulovcovy-mastale";

const SOURCES = [
  { label: "Mikroregion Maštale", url: "https://www.mastale.cz/cs/cyklistika-turistika" },
  { label: "Deník", url: "https://www.denik.cz/cestujeme-doma/toulovcovy-mastale.html" },
  { label: "Kudy z nudy", url: "https://www.kudyznudy.cz/aktivity/toulovcovy-mastale-za-prirodou-na-kole" },
];

type Props = { params: Promise<{ lang: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getTranslations(lang);

  return {
    title: t('mastale.title'),
    description: t('mastale.description'),
    alternates: buildAlternates(lang, PATH),
    openGraph: buildOpenGraph({
      lang,
      path: PATH,
      title: t('mastale.title'),
      description: t('mastale.description'),
      locale: t('common.locale'),
      siteName: t('hero.title'),
    }),
  };
}

export default async function MastalePage({ params }: Props) {
  const { lang } = await params;
  if (!isLang(lang)) notFound();
  const t = getTranslations(lang);

  const routes = [
    { title: t('mastale.route1.title'), length: t('mastale.route1.length'), text: t('mastale.route1.text') },
    { title: t('mastale.route2.title'), length: t('mastale.route2.length'), text: t('mastale.route2.text') },
    { title: t('mastale.route3.title'), length: t('mastale.route3.length'), text: t('mastale.route3.text') },
  ];

  return (
    <article className="py-16 md:py-24 bg-stone-50">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-14">
        <header>
          <h1 className="text-4xl md:text-5xl font-bold text-stone-900 mb-6 tracking-tight">{t('mastale.title')}</h1>
          <p className="text-lg md:text-xl text-stone-600 leading-relaxed">{t('mastale.intro')}</p>
        </header>

        <section>
          <h2 className="text-2xl md:text-3xl font-bold text-stone-900 mb-4">{t('mastale.routesTitle')}</h2>
          <p className="text-stone-600 leading-relaxed mb-6">{t('mastale.routesIntro')}</p>
          <ul className="space-y-4">
            {routes.map((route) => (
              <li key={route.title} className="bg-white border border-stone-200 rounded-2xl p-6 shadow-sm">
                <div className="flex items-baseline justify-between gap-4 mb-2">
                  <h3 className="text-xl font-bold text-stone-800">{route.title}</h3>
                  <span className="font-semibold text-stone-800 whitespace-nowrap">{route.length}</span>
                </div>
                <p className="text-stone-600 leading-relaxed">{route.text}</p>
              </li>
            ))}
          </ul>
        </section>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
          <section>
            <h2 className="text-2xl font-bold text-stone-900 mb-4">{t('mastale.seeTitle')}</h2>
            <ul className="list-disc pl-5 space-y-2 text-stone-600 leading-relaxed">
              {t('mastale.seeItems').split('\n').map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
          <section>
            <h2 className="text-2xl font-bold text-stone-900 mb-4">{t('mastale.tipsTitle')}</h2>
            <ul className="list-disc pl-5 space-y-2 text-stone-600 leading-relaxed">
              {t('mastale.tipsItems').split('\n').map((item) => <li key={item}>{item}</li>)}
            </ul>
          </section>
        </div>

        <section className="bg-stone-800 text-white rounded-2xl p-6 sm:p-10">
          <h2 className="text-2xl md:text-3xl font-bold mb-4">{t('mastale.stayTitle')}</h2>
          <p className="text-stone-200 leading-relaxed mb-6">{t('mastale.stayText')}</p>
          <Link href={`/${lang}#booking`} className="inline-block bg-white text-stone-900 px-6 py-3 rounded-full font-semibold hover:bg-stone-100 transition-colors">
            {t('mastale.stayCta')}
          </Link>
        </section>

        <footer className="text-sm text-stone-600 space-y-4">
          <p>
            {t('mastale.sources')}{' '}
            {SOURCES.map(({ label, url }, i) => (
              <span key={url}>
                {i > 0 && ', '}
                <a href={url} target="_blank" rel="noopener noreferrer" className="underline hover:text-stone-900">{label}</a>
              </span>
            ))}
          </p>
          <Link href={`/${lang}/trips`} className="inline-block font-semibold text-stone-800 underline underline-offset-4">
            {t('mastale.allTrips')}
          </Link>
        </footer>
      </div>
    </article>
  );
}
