import Hero from "@/components/Hero";
import Gallery from "@/components/Gallery";
import BookingSection from "@/components/BookingSection";
import { useTranslations } from "@/i18n/utils";
import Link from "next/link";

export const runtime = "edge";

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = useTranslations(lang as any);

  return (
    <>
      <div id="home">
        <Hero lang={lang} />
      </div>

      <section id="about" className="py-16 md:py-24 bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-stone-900 mb-8 md:mb-12 tracking-tight text-center">{t('nav.about')}</h2>
          <div className="flex flex-col md:flex-row gap-8 md:gap-12 items-center">
            <div className="md:w-[70%] prose prose-stone md:prose-lg text-stone-600 leading-relaxed space-y-6">
              <p className="font-medium text-stone-900 text-lg md:text-xl">{t('about.p1')}</p>
              <p className="text-base md:text-lg">{t('about.p2')}</p>
              <p className="text-base md:text-lg">{t('about.p3')}</p>
              <p className="font-bold text-stone-800">
                <Link href={`/${lang}/trips`} className="inline-flex items-center gap-2 hover:text-stone-600 transition-colors group">
                  {t('about.tripsNote')}
                  <span className="group-hover:translate-x-1 transition-transform">→</span>
                </Link>
              </p>
            </div>
            <div className="md:w-[30%] flex justify-center">
              <img src="/logo.svg" alt="Vila Hedvika" className="w-full max-w-[280px] h-auto" />
            </div>
          </div>
        </div>
      </section>

      <div id="gallery">
        <Gallery lang={lang} />
      </div>

      <BookingSection lang={lang} />
    </>
  );
}
