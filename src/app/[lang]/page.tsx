import Hero from "@/components/Hero";
import Gallery from "@/components/Gallery";
import BookingSection from "@/components/BookingSection";
import { useTranslations } from "@/i18n/utils";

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

      <section id="about" className="py-24 bg-white">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-4xl font-bold text-stone-900 mb-8 tracking-tight">{t('nav.about')}</h2>
          <div className="prose prose-stone prose-lg mx-auto text-stone-600 leading-relaxed space-y-6">
            <p>{t('about.p1')}</p>
            <p>{t('about.p2')}</p>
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
