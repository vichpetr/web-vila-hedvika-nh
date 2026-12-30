'use client';

import React, { useState, useCallback, useEffect } from 'react';
import AvailabilityCalendar from './AvailabilityCalendar';
import BookingBar from './BookingBar';
import ReservationForm from './ReservationForm';
import StaySummary from './StaySummary';
import { getTranslations } from '@/i18n/utils';
import { useBookingQuote } from '@/lib/useBookingQuote';

export default function BookingSection({ lang, nightlyPrice }: { lang: string; nightlyPrice: number | null }) {
  const t = getTranslations(lang as any);
  const [completed, setCompleted] = useState(false);
  const calendarRef = React.useRef<HTMLDivElement>(null);
  const [selection, setSelection] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });
  // Admin-issued bypass link (?rt=...) lifts the short-notice and season restrictions.
  const [bookingToken, setBookingToken] = useState<string | null>(null);

  useEffect(() => {
    const rt = new URLSearchParams(window.location.search).get('rt');
    if (rt) setBookingToken(rt);
  }, []);

  const handleRangeSelect = useCallback((start: string | null, end: string | null) => {
    setSelection(prev => {
      // Only update if values actually changed to prevent loops
      if (prev.start === start && prev.end === end) return prev;
      return { start, end };
    });
  }, []);

  const quote = useBookingQuote(selection.start, selection.end);

  const goToForm = () => {
    document.getElementById('reservation-form-anchor')?.scrollIntoView();
    document.getElementById('firstName')?.focus({ preventScroll: true });
  };

  return (
    <section id="booking" className="bg-sky py-14 lg:py-20">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
        <h2 className="text-3xl font-bold leading-tight tracking-tight text-stone-900 lg:text-[2.75rem]">{t('booking.heading')}</h2>

        <div ref={calendarRef} hidden={completed} className="mt-8 grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_380px]">
          <div className="-mx-5 min-w-0 sm:mx-0">
            <AvailabilityCalendar lang={lang} onRangeSelect={handleRangeSelect} bookingToken={bookingToken} />
          </div>
          <StaySummary lang={lang} start={selection.start} end={selection.end} quote={quote} onContinue={goToForm} />
        </div>

        {selection.start && (
          <div id="reservation-form-anchor" className="mt-6">
            <ReservationForm
              onSuccess={() => setCompleted(true)}
              onNewReservation={() => {
                setCompleted(false);
                window.dispatchEvent(new CustomEvent('reservation-completed'));
                requestAnimationFrame(() => calendarRef.current?.querySelector('h3')?.focus());
              }}
              lang={lang}
              startDate={selection.start}
              endDate={selection.end}
              quote={quote}
              bookingToken={bookingToken}
            />
          </div>
        )}
      </div>

      {!completed && (
        <BookingBar lang={lang} nightlyPrice={nightlyPrice} end={selection.end} quote={quote} formShown={!!selection.start} onContinue={goToForm} />
      )}
    </section>
  );
}
