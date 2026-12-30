import React from 'react';
import { Check } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';

export type BookingStep = 'dates' | 'contact';

export default function BookingSteps({ lang, step, onDates }: { lang: string; step: BookingStep; onDates: () => void }) {
  const t = getTranslations(lang as any);
  const badge = 'flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 font-bold';
  const active = `${badge} border-brand bg-brand text-white`;

  return (
    <ol aria-label={t('booking.steps.label')} className="flex items-center gap-3 text-lg text-stone-900">
      <li aria-current={step === 'dates' ? 'step' : undefined}>
        {step === 'dates' ? (
          <span className="flex min-h-11 items-center gap-2.5 font-bold"><span className={active}>1</span>{t('booking.steps.dates')}</span>
        ) : (
          <button type="button" onClick={onDates} className="flex min-h-11 items-center gap-2.5 underline-offset-4 hover:underline">
            <span className={`${badge} border-brand bg-white text-brand`}><Check aria-hidden="true" className="h-4 w-4" /></span>
            {t('booking.steps.dates')}
          </button>
        )}
      </li>
      <li aria-hidden="true" className="h-0.5 w-8 bg-stone-300" />
      <li
        aria-current={step === 'contact' ? 'step' : undefined}
        className={`flex min-h-11 items-center gap-2.5 ${step === 'contact' ? 'font-bold' : 'text-stone-600'}`}
      >
        <span className={step === 'contact' ? active : `${badge} border-stone-300 bg-white`}>2</span>
        {t('booking.steps.contact')}
      </li>
    </ol>
  );
}
