import Hero from "@/components/Hero";
import Facts from "@/components/Facts";
import Gallery from "@/components/Gallery";
import Reviews from "@/components/Reviews";
import BookingSection from "@/components/BookingSection";
import { getTranslations } from "@/i18n/utils";
import { getContactPhone, getPricing, getSeason } from "@/lib/settings";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function HomePage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
  const [pricing, season, phone] = await Promise.all([getPricing(), getSeason(), getContactPhone()]);
  const nightlyPrice = pricing?.nightlyPrice ?? null;

  const nearby = [
    { id: 'castle', href: null },
    { id: 'rocks', href: `/${lang}/trips/toulovcovy-mastale` },
    { id: 'town', href: null },
  ] as const;

  return (
    <>
      {/* On wide screens the hero and the facts fill the window below the navbar (88px and its border). */}
      <div className="lg:flex lg:min-h-[calc(100svh-89px)] lg:flex-col">
        <div id="home" className="lg:flex lg:flex-1">
          <Hero lang={lang} nightlyPrice={nightlyPrice} season={season} phone={phone} />
        </div>
        <Facts lang={lang} />
      </div>

      <section id="about" className="bg-white pt-14 lg:pt-20">
        <div className="mx-auto grid max-w-[1240px] gap-6 px-5 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-stone-900 lg:text-[2.75rem]">{t('home.house.title')}</h2>
          <div className="max-w-[62ch] space-y-4 text-lg leading-relaxed text-stone-700">
            <p>{t('about.p1')}</p>
            <p>{t('about.p2')}</p>
            <p>{t('about.p3')}</p>
          </div>
        </div>
      </section>

      <div id="gallery">
        <Gallery lang={lang} />
      </div>

      <BookingSection lang={lang} nightlyPrice={nightlyPrice} />

      {/* Location section — targets generic local search ("ubytování Litomyšl",
          "Toulovcovy Maštale", "Nové Hrady České Versailles") that the branded
          homepage copy never surfaced, and anchors the brand geographically so it
          stops competing with the same-named villa in Rožnov. */}
      <section id="location" className="on-surface bg-surface py-14 text-on-surface lg:py-20">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
          <div className="grid gap-6 lg:grid-cols-2 lg:gap-16">
            <h2 className="text-3xl font-bold leading-tight tracking-tight lg:text-[2.75rem]">{t('location.title')}</h2>
            <div className="max-w-[62ch] space-y-4 text-lg leading-relaxed text-surface-text">
              <p>{t('location.p1')}</p>
              <p>{t('location.p2')}</p>
              <p>{t('location.p3')}</p>
            </div>
          </div>
          <ul className="mt-10 border-t border-surface-line lg:mt-12">
            {nearby.map(({ id, href }) => (
              <li key={id} className="grid gap-x-8 gap-y-2 border-b border-surface-line py-6 md:grid-cols-[1fr_1.4fr_9rem] md:items-baseline">
                <h3 className="text-xl font-bold lg:text-2xl">
                  {href ? <Link href={href} className="underline underline-offset-4 hover:decoration-2">{t(`location.${id}.title`)}</Link> : t(`location.${id}.title`)}
                </h3>
                <p className="leading-relaxed text-surface-text">{t(`location.${id}.text`)}</p>
                <p className="font-semibold text-surface-text md:text-right">{t(`location.${id}.distance`)}</p>
              </li>
            ))}
          </ul>
          <Link href={`/${lang}/trips`} className="btn btn-surface mt-8">{t('location.ctaTrips')}</Link>
        </div>
      </section>

      <Reviews lang={lang} />
    </>
  );
}
