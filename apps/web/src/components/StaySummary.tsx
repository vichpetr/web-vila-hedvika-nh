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
    <aside aria-labelledby="stay-summary" className={`-mx-5 on-brand rounded-xl bg-brand p-5 text-white sm:mx-0 sm:p-7 xl:rounded-none ${step === 'contact' ? 'hidden xl:block' : ''}`}>
      <h3 id="stay-summary" className="text-2xl font-bold text-white">{t('booking.stay.title')}</h3>
      {start && end ? (
        <div className="animate-fade-in">
          <dl className="mt-5 space-y-3">
            <div className="flex justify-between gap-4">
              <dt className="text-brand-text">{t('calendar.arrival')} {t('calendar.after')} {checkinTime}</dt>
              <dd className="font-semibold text-white">{date(start)}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-brand-line pb-4">
              <dt className="text-brand-text">{t('calendar.departure')} {t('calendar.until')} {checkoutTime}</dt>
              <dd className="font-semibold text-white">{date(end)}</dd>
            </div>
            {pricePerNight != null && (
              <div className="flex justify-between gap-4">
                <dt className="text-brand-text">{nightsLabel} × {money(pricePerNight)}</dt>
                <dd className="font-semibold text-white">{money(nights * pricePerNight)}</dd>
              </div>
            )}
            {surchargeAmount > 0 && (
              <div>
                <div className="flex justify-between gap-4">
                  <dt className="text-brand-text">{t('booking.singleNightSurcharge').replace('{pct}', String(surchargePct))}</dt>
                  <dd className="whitespace-nowrap font-semibold text-white">+{money(surchargeAmount)}</dd>
                </div>
                {/* The guest hasn't committed to more nights yet — nudge that a longer stay
                    drops the overhead surcharge. */}
                <p className="mt-1 text-sm text-brand-text">{t('booking.singleNightHint')}</p>
              </div>
            )}
            <div className="flex items-baseline justify-between gap-4 pt-2">
              <dt className="text-brand-text">{t('booking.stay.total')}</dt>
              <dd className="text-right text-3xl font-bold tracking-tight text-white">
                {total != null ? money(total) : <span className="text-lg tracking-normal">{t('rules.priceOnRequest')}</span>}
              </dd>
            </div>
          </dl>
          {step === 'dates' ? (
            <button type="button" onClick={onContinue} className="btn btn-light mt-6 min-h-14 w-full text-lg">
              {t('booking.stay.continue')}
            </button>
          ) : (
            <button type="button" onClick={onChangeDates} className="btn mt-6 min-h-12 w-full border-white text-white hover:bg-brand-deep">
              {t('booking.stay.change')}
            </button>
          )}
          <p className="mt-4 text-brand-text">{t('booking.stay.payment')}</p>
        </div>
      ) : (
        <p className="mt-4 text-lg leading-relaxed text-brand-text">{t('booking.stay.empty')}</p>
      )}
    </aside>
  );
}
