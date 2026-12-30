import { getDB } from "@/lib/cloudflare";
import { getTranslations } from "@/i18n/utils";
import Link from "next/link";
import { Check, Phone } from "lucide-react";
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

  const facts = [
    {
      label: t('rules.pricingUnit'),
      value: pricePerNight ? `${Number(pricePerNight).toLocaleString(t('common.locale'))} ${t('common.currency')}` : t('rules.priceOnRequest'),
    },
    { label: t('calendar.arrival'), value: `${t('calendar.after')} ${checkinTime}` },
    { label: t('calendar.departure'), value: `${t('calendar.until')} ${checkoutTime}` },
    { label: t('rules.pricingCapacity'), value: t('rules.pricingCapacityValue') },
  ];
  const phoneLink = `tel:${contactPhone.replace(/\s/g, '')}`;
  const container = 'mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8';

  return (
    <>
      <section className="on-surface bg-surface py-12 text-on-surface lg:py-16">
        <div className={container}>
          <h1 className="text-4xl font-bold leading-[1.1] tracking-tight lg:text-5xl">{t('rules.title')}</h1>
          <dl className="mt-10 grid grid-cols-2 gap-x-6 gap-y-8 lg:grid-cols-[1.2fr_1fr_1fr_1.8fr]">
            {facts.map(({ label, value }, i) => (
              <div key={label} className={`border-l-2 border-surface-btn pl-4 lg:pr-4 ${i === 0 || i === 3 ? 'col-span-2 lg:col-span-1' : ''}`}>
                <dt className="text-surface-text">{label}</dt>
                <dd className={`mt-1 font-bold ${i === 0 ? 'text-4xl text-surface-btn' : i === 3 ? 'text-lg leading-snug' : 'text-2xl'}`}>{value}</dd>
              </div>
            ))}
          </dl>
          <div className="mt-10 flex flex-col items-start gap-x-10 gap-y-6 lg:flex-row lg:items-center">
            <Link href={`/${lang}#booking`} className="btn btn-surface min-h-14 shrink-0 px-8 text-lg">{t('rules.goToBooking')}</Link>
            <p className="max-w-[75ch] leading-relaxed text-surface-text">{t('rules.pricingNote')}</p>
          </div>
        </div>
      </section>

      <section className="bg-white py-14 lg:py-20">
        <div className={`${container} grid gap-14 md:grid-cols-2 lg:gap-16`}>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 lg:text-3xl">{t('rules.included')}</h2>
            <ul className="mt-6 divide-y divide-stone-200 border-y border-stone-200">
              {included.map((item: string, idx: number) => (
                <li key={idx} className="flex items-center gap-4 py-3.5 text-lg text-stone-900">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-surface text-surface-btn">
                    <Check aria-hidden="true" className="size-5" />
                  </span>
                  {item}
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 lg:text-3xl">{t('rules.houseRulesTitle')}</h2>
            <p className="mt-6 whitespace-pre-wrap rounded-md bg-tint p-6 text-lg leading-loose text-stone-900">{houseRules}</p>
          </div>
        </div>
      </section>

      <section id="emails" className="border-t border-stone-200 bg-white py-14 lg:py-20">
        <div className={container}>
          <div className="max-w-[72ch]">
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 lg:text-3xl">{t('rules.emailsTitle')}</h2>
            {t('rules.emailsText').split('\n').map(text => (
              <p key={text} className="mt-4 text-lg leading-relaxed text-stone-700">{text}</p>
            ))}
          </div>
        </div>
      </section>

      <section className="bg-tint py-14 lg:py-16">
        <div className={`${container} grid items-center gap-8 lg:grid-cols-[2fr_auto] lg:gap-16`}>
          <div className="max-w-[62ch]">
            <h2 className="text-2xl font-bold tracking-tight text-stone-900 lg:text-3xl">{t('rules.questionTitle')}</h2>
            <p className="mt-3 text-lg leading-relaxed text-stone-700">{t('rules.questionText')}</p>
            <p className="mt-3 leading-relaxed text-stone-700">
              {shortNoticeParts[0]}
              <a href={phoneLink} className="whitespace-nowrap font-semibold text-brand underline underline-offset-4">{contactPhone}</a>
              {shortNoticeParts[1] || ''}
            </p>
          </div>
          <a href={phoneLink} className="btn btn-primary min-h-14 px-8 text-lg">
            <Phone aria-hidden="true" className="size-5" />
            {t('rules.callUs')}
          </a>
        </div>
      </section>
    </>
  );
}
