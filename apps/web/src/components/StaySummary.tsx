import React from 'react';
import { getTranslations } from '@/i18n/utils';
import type { BookingStep } from './BookingSteps';
import type { BookingQuote } from '@/lib/useBookingQuote';

interface Props {
  lang: string;
  start: string | null;
  end: string | null;
  quote: BookingQuote;
  step: BookingStep;
  onContinue: () => void;
  onChangeDates: () => void;
}

export default function StaySummary({ lang, start, end, quote, step, onContinue, onChangeDates }: Props) {
  const t = getTranslations(lang as any);
  const locale = t('common.locale');
  const money = (n: number) => `${n.toLocaleString(locale)} ${t('common.currency')}`;
  const date = (s: string) => new Date(s).toLocaleDateString(locale);
  const { nights, pricePerNight, surchargePct, surchargeAmount, total, checkinTime, checkoutTime } = quote;
  const nightsLabel = `${nights} ${t(`common.night.${nights === 1 ? '1' : nights < 5 ? '2_4' : '5_plus'}` as any)}`;

  return (
    <aside aria-labelledby="stay-summary" className={`-mx-5 rounded-xl bg-white p-5 sm:mx-0 sm:p-7 ${step === 'contact' ? 'hidden xl:block' : ''}`}>
      <h3 id="stay-summary" className="text-2xl font-bold text-stone-900">{t('booking.stay.title')}</h3>
      {start && end ? (
        <div className="animate-fade-in">
          <dl className="mt-5 space-y-3">
            <div className="flex justify-between gap-4">
              <dt className="text-stone-700">{t('calendar.arrival')} {t('calendar.after')} {checkinTime}</dt>
              <dd className="font-semibold text-stone-900">{date(start)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-stone-200 pb-4">
              <dt className="text-stone-700">{t('calendar.departure')} {t('calendar.until')} {checkoutTime}</dt>
              <dd className="font-semibold text-stone-900">{date(end)}</dd>
            </div>
            {pricePerNight != null && (
              <div className="flex justify-between gap-4">
                <dt className="text-stone-700">{nightsLabel} × {money(pricePerNight)}</dt>
                <dd className="font-semibold text-stone-900">{money(nights * pricePerNight)}</dd>
              </div>
            )}
            {surchargeAmount > 0 && (
              <div>
                <div className="flex justify-between gap-4">
                  <dt className="text-stone-700">{t('booking.singleNightSurcharge').replace('{pct}', String(surchargePct))}</dt>
                  <dd className="whitespace-nowrap font-semibold text-stone-900">+{money(surchargeAmount)}</dd>
                </div>
                {/* The guest hasn't committed to more nights yet — nudge that a longer stay
                    drops the overhead surcharge. */}
                <p className="mt-1 text-sm text-stone-500">{t('booking.singleNightHint')}</p>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 pt-2">
              <dt className="text-stone-700">{t('booking.stay.total')}</dt>
              <dd className="text-right text-3xl font-bold tracking-tight text-stone-900">
                {total != null ? money(total) : <span className="text-lg tracking-normal">{t('rules.priceOnRequest')}</span>}
              </dd>
            </div>
          </dl>
          {step === 'dates' ? (
            <button type="button" onClick={onContinue} className="btn btn-primary mt-6 min-h-14 w-full text-lg">
              {t('booking.stay.continue')}
            </button>
          ) : (
            <button type="button" onClick={onChangeDates} className="btn btn-outline mt-6 w-full">
              {t('booking.stay.change')}
            </button>
          )}
          <p className="mt-4 text-stone-500">{t('booking.stay.payment')}</p>
        </div>
      ) : (
        <p className="mt-4 text-lg leading-relaxed text-stone-600">{t('booking.stay.empty')}</p>
      )}
    </aside>
  );
}
