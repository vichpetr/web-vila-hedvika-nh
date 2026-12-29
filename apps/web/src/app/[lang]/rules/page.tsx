import { getDB } from "@/lib/cloudflare";
import { getTranslations } from "@/i18n/utils";
import Link from "next/link";
import { Check, AlertTriangle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { buildAlternates, buildOpenGraph, isLang } from "@/lib/site";
import { NAP } from "@/lib/business";
import { DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL, parseDaysSetting } from "@vila-hedvika/shared";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ lang: string }>;
}): Promise<Metadata> {
  const { lang } = await params;
  if (!isLang(lang)) return {};
  const t = getTranslations(lang);

  return {
    title: t('rules.title'),
    description: t('rules.description'),
    alternates: buildAlternates(lang, '/rules'),
    openGraph: buildOpenGraph({
      lang,
      path: '/rules',
      title: t('rules.title'),
      description: t('rules.description'),
      locale: t('common.locale'),
      siteName: t('hero.title'),
    }),
  };
}

export default async function RulesPage({
  params,
}: {
  params: Promise<{ lang: string }>;
}) {
  const { lang } = await params;
  const t = getTranslations(lang as any);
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

  const houseRules = settingsMap[`house_rules_${lang}`] || t('rules.houseRulesItems');
  // Check-in / check-out come from the single source of truth (settings), so every
  // place that shows them stays consistent when the admin changes the parameter.
  const checkinTime = settingsMap['checkin_time']?.trim() || '16:00';
  const checkoutTime = settingsMap['checkout_time']?.trim() || '10:00';
  const bookingMinDays = parseDaysSetting(settingsMap['booking_min_days_before_arrival'], DEFAULT_BOOKING_MIN_DAYS_BEFORE_ARRIVAL);
  const contactPhone = settingsMap['contact_phone']?.trim() || NAP.phone;
  const shortNoticeParts = t('rules.shortNoticeNote').replace('{days}', String(bookingMinDays)).split('{phone}');
  // No hardcoded fallback: a stale default here silently quoted guests a price that
  // was never real. If settings are unreachable, say so instead of inventing one.
  const pricePerNight = settingsMap['price_per_night'] || null;

  const includedRaw = settingsMap[`equipment_included_${lang}`];
  const included = includedRaw ? includedRaw.split('\n').filter((i: string) => i.trim()) : t('rules.includedItems').split('\n');

  return (
    <div className="py-24 bg-white">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h1 className="text-4xl font-bold text-stone-900 mb-4">{t('rules.title')}</h1>
          <div className="w-20 h-1 bg-stone-800 mx-auto"></div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-12">
          <div className="md:col-span-2 space-y-12">
            <section>
              <h2 className="text-2xl font-bold text-stone-800 mb-6">{t('rules.included')}</h2>
              <ul className="grid grid-cols-1 gap-4">
                {included.map((item: string, idx: number) => (
                  <li key={idx} className="flex items-start">
                    <Check className="h-5 w-5 text-green-500 mr-2 shrink-0" />
                    <span className="text-stone-600 text-base">{item}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2 className="text-2xl font-bold text-stone-800 mb-6">{t('rules.houseRulesTitle')}</h2>
              <div className="mb-6 grid grid-cols-2 gap-4">
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4">
                  <p className="text-[11px] uppercase tracking-wider text-stone-400 mb-1">{t('calendar.arrival')}</p>
                  <p className="text-lg font-bold text-stone-900">{t('calendar.after')} {checkinTime}</p>
                </div>
                <div className="bg-stone-50 border border-stone-200 rounded-xl p-4">
                  <p className="text-[11px] uppercase tracking-wider text-stone-400 mb-1">{t('calendar.departure')}</p>
                  <p className="text-lg font-bold text-stone-900">{t('calendar.until')} {checkoutTime}</p>
                </div>
              </div>
              <div className="prose prose-stone max-w-none text-stone-600 leading-relaxed whitespace-pre-wrap text-base">
                {houseRules}
              </div>
              <div className="mt-6 flex items-start bg-stone-50 border border-stone-200 rounded-xl p-4">
                <AlertTriangle className="h-5 w-5 text-amber-500 mr-3 shrink-0 mt-0.5" />
                <p className="text-stone-600 text-sm">
                  {shortNoticeParts[0]}
                  <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="font-semibold text-stone-800 hover:underline whitespace-nowrap">{contactPhone}</a>
                  {shortNoticeParts[1] || ''}
                </p>
              </div>
            </section>
          </div>

          <div className="space-y-8">
            <section className="bg-stone-50 p-5 sm:p-8 rounded-2xl border border-stone-100 shadow-sm">
              <h2 className="text-xl font-bold text-stone-800 mb-6 text-center">{t('rules.pricingTitle')}</h2>
              <div className="space-y-4">
                <div className="border-b border-stone-200 pb-4">
                  <span className="block text-sm text-stone-500">{t('rules.pricingUnit')}</span>
                  {pricePerNight ? (
                    <span className="block text-2xl font-bold text-stone-900 mt-1">{pricePerNight} {t('common.currency')}</span>
                  ) : (
                    <span className="block text-base font-semibold text-stone-700 mt-1">{t('rules.priceOnRequest')}</span>
                  )}
                </div>
                <div className="border-b border-stone-200 pb-4">
                  <span className="block text-sm text-stone-500">{t('rules.pricingCapacity')}</span>
                  <span className="block text-lg font-semibold text-stone-900 mt-1">{t('rules.pricingCapacityValue')}</span>
                </div>
                <p className="text-xs text-stone-500 italic mt-4 text-center">
                  {t('rules.pricingNote')}
                </p>
              </div>
            </section>

            <section className="bg-stone-800 text-white p-5 sm:p-8 rounded-2xl shadow-lg">
              <h2 className="text-xl font-bold mb-4">{t('rules.questionTitle')}</h2>
              <p className="text-stone-300 text-sm mb-4">
                {t('rules.questionText')}
              </p>
              <p className="text-stone-300 text-sm mb-6 flex items-center">
                <Phone className="h-4 w-4 mr-2 shrink-0" />
                <span>{t('rules.callUs')}:{' '}
                  <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="font-semibold text-white hover:underline whitespace-nowrap">{contactPhone}</a>
                </span>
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
