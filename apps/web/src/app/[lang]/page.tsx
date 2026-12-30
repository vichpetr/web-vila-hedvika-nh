import Hero from "@/components/Hero";
import Gallery from "@/components/Gallery";
import Reviews from "@/components/Reviews";
import BookingSection from "@/components/BookingSection";
import { getTranslations } from "@/i18n/utils";
import { getBookingComRating } from "@/lib/settings";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
  const bookingCom = await getBookingComRating();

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
              <img src="/logo.svg" alt="Vila Hedvika" width={718} height={272} className="w-full max-w-[280px] h-auto" />
            </div>
          </div>
        </div>
      </section>

      <div id="gallery">
        <Gallery lang={lang} />
      </div>

      {/* Location section — targets generic local search ("ubytování Litomyšl",
          "Toulovcovy Maštale", "Nové Hrady České Versailles") that the branded
          homepage copy never surfaced, and anchors the brand geographically so it
          stops competing with the same-named villa in Rožnov. */}
      <section id="location" className="py-16 md:py-24 bg-stone-50 border-t border-stone-100">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl md:text-4xl font-bold text-stone-900 mb-8 md:mb-12 tracking-tight text-center">{t('location.title')}</h2>
          <div className="max-w-3xl mx-auto prose prose-stone md:prose-lg text-stone-600 leading-relaxed space-y-6 text-center">
            <p className="text-base md:text-lg">{t('location.p1')}</p>
            <p className="text-base md:text-lg">{t('location.p2')}</p>
            <p className="text-base md:text-lg">{t('location.p3')}</p>
          </div>
          <ul className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-4xl mx-auto">
            {[
              { label: t('location.poi1') },
              { label: t('location.poi2'), href: `/${lang}/trips/toulovcovy-mastale` },
              { label: t('location.poi3') },
            ].map(({ label, href }) => (
              <li key={label} className="bg-white border border-stone-200 rounded-xl p-5 text-center text-stone-800 font-semibold shadow-sm">
                {href ? (
                  <Link href={href} className="underline underline-offset-4 hover:text-stone-600 transition-colors">{label}</Link>
                ) : label}
              </li>
            ))}
          </ul>
          <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
            <Link href={`/${lang}/trips`} className="inline-flex items-center justify-center gap-2 bg-stone-900 text-white px-6 py-3 rounded-full font-semibold hover:bg-stone-800 transition-colors">
              {t('location.ctaTrips')}
              <span className="transition-transform group-hover:translate-x-1">→</span>
            </Link>
            <Link href={`/${lang}/rules`} className="inline-flex items-center justify-center gap-2 bg-white text-stone-900 border border-stone-300 px-6 py-3 rounded-full font-semibold hover:bg-stone-100 transition-colors">
              {t('location.ctaRules')}
            </Link>
          </div>
        </div>
      </section>

      <Reviews lang={lang} bookingCom={bookingCom} />

      <BookingSection lang={lang} />
    </>
  );
}
