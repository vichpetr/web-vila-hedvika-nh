'use client';

import React, { useEffect, useState } from 'react';
import { getTranslations } from '@/i18n/utils';
import type { BookingStep } from './BookingSteps';
import type { BookingQuote } from '@/lib/useBookingQuote';

interface Props {
  lang: string;
  nightlyPrice: number | null;
  end: string | null;
  quote: BookingQuote;
  step: BookingStep;
  onContinue: () => void;
}

/** Phone-only bar pinned to the bottom edge: offers the calendar first, then the picked stay. */
export default function BookingBar({ lang, nightlyPrice, end, quote, step, onContinue }: Props) {
  const t = getTranslations(lang as any);
  const locale = t('common.locale');
  const [visible, setVisible] = useState<Record<string, boolean>>({});

  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      setVisible(prev => ({ ...prev, ...Object.fromEntries(entries.map(e => [e.target.id, e.isIntersecting])) }));
    });
    for (const id of ['booking', 'stay-summary']) {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, []);

  // While the guest picks nights the bar steps aside only for the summary, which has the same button.
  const picked = end != null;
  if (picked && step === 'dates' ? visible['stay-summary'] : visible.booking) return null;

  const { nights, total } = quote;
  const nightsLabel = t(`common.night.${nights === 1 ? '1' : nights < 5 ? '2_4' : '5_plus'}` as any);
  const price = picked ? total : nightlyPrice;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 flex items-center justify-between gap-4 border-t border-stone-200 bg-white px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:hidden">
      <p className="leading-tight text-stone-900">
        {price != null && <strong className="block text-lg font-bold">{price.toLocaleString(locale)} {t('common.currency')}</strong>}
        <span className="text-stone-600">{picked ? `${nights} ${nightsLabel}` : t('hero.perNight')}</span>
      </p>
      {picked ? (
        <button type="button" onClick={onContinue} className="btn btn-primary min-h-12 px-6">{t('booking.stay.short')}</button>
      ) : (
        <a href="#booking" className="btn btn-primary min-h-12 px-6">{t('nav.selectDates')}</a>
      )}
    </div>
  );
}
