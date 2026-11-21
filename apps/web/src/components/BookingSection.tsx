'use client';

import React, { useState, useCallback, useEffect } from 'react';
import AvailabilityCalendar from './AvailabilityCalendar';
import ReservationForm from './ReservationForm';
import { getTranslations } from '@/i18n/utils';

export default function BookingSection({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [completed, setCompleted] = useState(false);
  const calendarRef = React.useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });
  // Admin-issued bypass link (?rt=...) lifts the short-notice booking restriction.
  const [bookingToken, setBookingToken] = useState<string | null>(null);

  useEffect(() => {
    const rt = new URLSearchParams(window.location.search).get('rt');
    if (rt) setBookingToken(rt);
  }, []);

  useEffect(() => {
    if (selection.start && selection.end) {
      document.getElementById('reservation-form-anchor')?.scrollIntoView({
        behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth',
        block: 'start',
      });
    }
  }, [selection.start, selection.end]);

  const handleRangeSelect = useCallback((start: string | null, end: string | null) => {
    setSelection(prev => {
      // Only update if values actually changed to prevent loops
      if (prev.start === start && prev.end === end) return prev;
      return { start, end };
    });
  }, []);

  return (
    <section id="booking" className="py-16 md:py-24 bg-stone-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center mb-8 md:mb-16">
          <h2 className="text-3xl md:text-4xl font-bold text-stone-900 mb-4">{t('nav.booking')}</h2>
          <p className="text-stone-600 max-w-2xl mx-auto text-sm md:text-base">{t('booking.subtitle')}</p>
        </div>

        <div className="space-y-12">
          <div ref={calendarRef} hidden={completed} className="-mx-4 sm:mx-0">
            <AvailabilityCalendar lang={lang} onRangeSelect={handleRangeSelect} bookingToken={bookingToken} />
          </div>

          {selection.start && (
            <div id="reservation-form-anchor" className="scroll-mt-24">
              <ReservationForm
                onSuccess={() => setCompleted(true)}
                onNewReservation={() => {
                  setCompleted(false);
                  window.dispatchEvent(new CustomEvent('reservation-completed'));
                  requestAnimationFrame(() => calendarRef.current?.querySelector('button')?.focus());
                }}
                lang={lang}
                startDate={selection.start}
                endDate={selection.end}
                bookingToken={bookingToken}
              />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
