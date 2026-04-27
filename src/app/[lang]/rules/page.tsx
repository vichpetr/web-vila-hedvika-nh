import { getDB } from "@/lib/cloudflare";
import { useTranslations } from "@/i18n/utils";
import Link from "next/link";
import { Check, AlertTriangle } from "lucide-react";

export const runtime = "edge";

export default async function RulesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = useTranslations(lang as any);
  const db = getDB();

  let settingsMap: Record<string, string> = {};
  
  if (db) {
    try {
      const { results: allSettings } = await db.prepare("SELECT * FROM settings").all();
      settingsMap = Object.fromEntries(allSettings.map((s: any) => [s.key, s.value]));
    } catch (e) {
      console.error("Error fetching settings:", e);
    }
  }

  const houseRules = settingsMap[`house_rules_${lang}`] || (lang === 'cs' ? "Domovní řád bude brzy doplněn." : "House rules will be added soon.");
  const pricePerNight = settingsMap['price_per_night'] || "3500";

  const included = (settingsMap[`equipment_included_${lang}`] || "").split('\n').filter((i: string) => i.trim());
  const extra = (settingsMap[`equipment_extra_${lang}`] || "").split('\n').filter((i: string) => i.trim());

  return (
    <div className="py-24 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-stone-900 mb-4">{t('nav.rules')}</h1>
          <div className="w-20 h-1 bg-stone-800 mx-auto"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="md:col-span-2 space-y-12">
            <section>
              <h2 className="text-2xl font-bold text-stone-800 mb-6">{t('rules.included')}</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {included.map((item: string, idx: number) => (
                  <li key={idx} className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 shrink-0" />
                    <span className="text-stone-600 text-sm">{item}</span>
                  </li>
                ))}
                {included.length === 0 && <li className="text-stone-400 italic text-sm">Informace o vybavení připravujeme.</li>}
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-stone-800 mb-6">{t('rules.extra')}</h2>
              <ul className="space-y-4">
                {extra.map((item: string, idx: number) => (
                  <li key={idx} className="flex items-start">
                    <AlertTriangle className="h-5 w-5 text-amber-500 mr-2 shrink-0" />
                    <span className="text-stone-600 text-sm">{item}</span>
                  </li>
                ))}
                {extra.length === 0 && <li className="text-stone-400 italic text-sm">Informace o službách za příplatek připravujeme.</li>}
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-stone-800 mb-6">{t('rules.houseRulesTitle')}</h2>
              <div className="prose prose-stone max-w-none text-stone-600 leading-relaxed whitespace-pre-wrap text-sm">
                {houseRules}
              </div>
            </section>
          </div>

          <div className="space-y-8">
            <section className="bg-stone-50 p-8 rounded-2xl border border-stone-100 shadow-sm">
              <h2 className="text-xl font-bold text-stone-800 mb-6 text-center">{t('rules.pricingTitle')}</h2>
              <div className="space-y-4">
                <div className="flex justify-between items-center border-b border-stone-200 pb-4">
                  <span className="text-stone-600">{t('rules.pricingUnit')}</span>
                  <span className="text-xl font-bold text-stone-900">{pricePerNight} {lang === 'cs' ? 'Kč' : 'CZK'}</span>
                </div>
                <p className="text-xs text-stone-500 italic mt-4 text-center">
                  {t('rules.pricingNote')}
                </p>
              </div>
            </section>

            <section className="bg-stone-800 text-white p-8 rounded-2xl shadow-lg">
              <h2 className="text-xl font-bold mb-4">{t('rules.questionTitle')}</h2>
              <p className="text-stone-300 text-sm mb-6">
                {t('rules.questionText')}
              </p>
              <Link href={`/${lang}#booking`} className="block w-full text-center bg-white text-stone-900 py-3 rounded-md font-bold hover:bg-stone-100 transition-colors">
                {t('rules.goToBooking')}
              </Link>
            </section>
          </div>
        </div>
      </div>
    </div>
  );
}
