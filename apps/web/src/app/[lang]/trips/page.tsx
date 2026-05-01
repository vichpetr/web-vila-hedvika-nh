import { useTranslations } from "@/i18n/utils";
import Link from "next/link";
import { Bike, Landmark, Waves, Telescope, PawPrint, Package, ExternalLink } from "lucide-react";
import type { Metadata } from "next";

export const runtime = "edge";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  const t = useTranslations(lang as any);

  return {
    title: t('trips.title'),
    description: t('trips.description'),
  };
}

export default async function TripsPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = useTranslations(lang as any);

  return (
    <div className="py-24 bg-stone-50 min-h-screen">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header Section */}
        <div className="text-center mb-16">
          <h1 className="text-4xl md:text-5xl font-bold text-stone-900 mb-6 tracking-tight">
            {t('trips.title')}
          </h1>
          <div className="w-24 h-1.5 bg-stone-800 mx-auto mb-8"></div>
          <p className="text-lg text-stone-600 max-w-2xl mx-auto leading-relaxed">
            {t('trips.subtitle')}
          </p>
        </div>

        <div className="space-y-16">
          {/* Cycling Section */}
          <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-200">
            <div className="flex items-center gap-4 mb-8">
              <div className="bg-stone-100 p-3 rounded-2xl">
                <Bike className="h-8 w-8 text-stone-800" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.cycling.title')}</h2>
            </div>
            
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-bold text-stone-800 mb-2">{t('trips.cycling.mastale.title')}</h3>
                <p className="text-stone-600 leading-relaxed">
                  {t('trips.cycling.mastale.text')}
                </p>
              </div>
              <div className="bg-stone-50 p-6 rounded-2xl border border-stone-100 italic text-stone-500 text-sm flex items-start gap-3">
                <ExternalLink className="h-4 w-4 shrink-0 mt-0.5" />
                <p>{t('trips.cycling.moreInfo')}</p>
              </div>
            </div>
          </section>

          {/* History Section */}
          <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-200">
            <div className="flex items-center gap-4 mb-10">
              <div className="bg-stone-100 p-3 rounded-2xl">
                <Landmark className="h-8 w-8 text-stone-800" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.history.title')}</h2>
            </div>
            
            <div className="grid grid-cols-1 gap-10">
              {[
                { key: 'nh' },
                { key: 'litomysl' },
                { key: 'policka' },
                { key: 'chrudim' },
                { key: 'kunetice' }
              ].map(item => (
                <div key={item.key} className="border-l-4 border-stone-100 pl-6 py-1">
                  <h3 className="text-xl font-bold text-stone-800 mb-3">{t(`trips.history.${item.key}.title` as any)}</h3>
                  <p className="text-stone-600 leading-relaxed">{t(`trips.history.${item.key}.text` as any)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Swimming Section */}
          <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-200">
            <div className="flex items-center gap-4 mb-8">
              <div className="bg-stone-100 p-3 rounded-2xl">
                <Waves className="h-8 w-8 text-stone-800" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.swimming.title')}</h2>
            </div>
            
            <p className="text-stone-500 mb-8 font-medium">{t('trips.swimming.subtitle')}</p>
            
            <div className="grid grid-cols-1 gap-8">
              {['roudna', 'myto', 'litomysl'].map(key => (
                <div key={key}>
                  <h3 className="text-lg font-bold text-stone-800 mb-2">{t(`trips.swimming.${key}.title` as any)}</h3>
                  <p className="text-stone-600">{t(`trips.swimming.${key}.text` as any)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Lookout Towers */}
          <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-200">
            <div className="flex items-center gap-4 mb-8">
              <div className="bg-stone-100 p-3 rounded-2xl">
                <Telescope className="h-8 w-8 text-stone-800" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.lookout.title')}</h2>
            </div>
            
            <p className="text-stone-500 mb-8 font-medium">{t('trips.lookout.subtitle')}</p>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {['toulovec', 'boruvka', 'terezka'].map(key => (
                <div key={key} className="bg-stone-50 p-6 rounded-2xl border border-stone-100 hover:border-stone-300 transition-colors">
                  <h3 className="font-bold text-stone-800 mb-3">{t(`trips.lookout.${key}.title` as any)}</h3>
                  <p className="text-sm text-stone-600 line-clamp-3">{t(`trips.lookout.${key}.text` as any)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Pasicka Section */}
          <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-200">
            <div className="flex items-center gap-4 mb-6">
              <div className="bg-stone-100 p-3 rounded-2xl">
                <PawPrint className="h-8 w-8 text-stone-800" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.pasicka.title')}</h2>
            </div>
            <p className="text-stone-600 leading-relaxed">{t('trips.pasicka.text')}</p>
          </section>

          {/* Other Tips */}
          <section className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-stone-200">
            <div className="flex items-center gap-4 mb-10">
              <div className="bg-stone-100 p-3 rounded-2xl">
                <Package className="h-8 w-8 text-stone-800" />
              </div>
              <h2 className="text-2xl md:text-3xl font-bold text-stone-900">{t('trips.other.title')}</h2>
            </div>
            
            <div className="space-y-10">
              {['kopec', 'slatiny', 'peklo'].map(key => (
                <div key={key}>
                  <h3 className="text-xl font-bold text-stone-800 mb-3">{t(`trips.other.${key}.title` as any)}</h3>
                  <p className="text-stone-600 leading-relaxed">{t(`trips.other.${key}.text` as any)}</p>
                </div>
              ))}
            </div>
          </section>

          {/* Footer Call to Action */}
          <section className="bg-stone-900 text-white p-10 md:p-16 rounded-[2.5rem] text-center shadow-2xl overflow-hidden relative group">
            <div className="absolute inset-0 bg-stone-800/50 group-hover:scale-105 transition-transform duration-700 pointer-events-none"></div>
            <div className="relative z-10">
              <h2 className="text-3xl font-bold mb-6 italic">{t('rules.questionTitle')}</h2>
              <p className="text-stone-400 mb-10 text-lg max-w-xl mx-auto">
                {t('rules.questionText')}
              </p>
              <Link href={`/${lang}#booking`} className="inline-block bg-white text-stone-900 px-10 py-4 rounded-full font-bold hover:bg-stone-100 transition-all shadow-xl hover:scale-105 active:scale-95">
                {t('rules.goToBooking')}
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
