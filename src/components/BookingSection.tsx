'use client';

import React, { useState, useCallback } from 'react';
import AvailabilityCalendar from './AvailabilityCalendar';
import ReservationForm from './ReservationForm';
import { useTranslations } from '../i18n/utils';

export default function BookingSection({ lang }: { lang: string }) {
  const t = useTranslations(lang as any);
  const [selection, setSelection] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });

  const handleRangeSelect = useCallback((start: string | null, end: string | null) => {
    setSelection(prev => {
      // Only update if values actually changed to prevent loops
      if (prev.start === start && prev.end === end) return prev;
      return { start, end };
    });
  }, []);

  return (
    <section id="booking" className="py-24 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-16">
          <h2 className="text-4xl font-bold text-stone-900 mb-4">{t('nav.booking')}</h2>
          <p className="text-stone-600 max-w-2xl mx-auto">Vyberte si termín v kalendáři a vyplňte krátký formulář. Brzy se vám ozveme.</p>
        </div>

        <div className="space-y-12">
          <AvailabilityCalendar lang={lang} onRangeSelect={handleRangeSelect} />
          
          {selection.start && (
            <div id="reservation-form-anchor" className="scroll-mt-24">
              <ReservationForm 
                lang={lang} 
                startDate={selection.start} 
                endDate={selection.end} 
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
