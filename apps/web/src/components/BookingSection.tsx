'use client';

import React, { useState, useCallback, useEffect } from 'react';
import AvailabilityCalendar from './AvailabilityCalendar';
import BookingBar from './BookingBar';
import BookingSteps, { type BookingStep } from './BookingSteps';
import ReservationForm from './ReservationForm';
import StaySummary from './StaySummary';
import { getTranslations } from '@/i18n/utils';
import { useBookingQuote } from '@/lib/useBookingQuote';

export default function BookingSection({ lang, nightlyPrice }: { lang: string; nightlyPrice: number | null }) {
  const t = getTranslations(lang as any);
  const [step, setStep] = useState<BookingStep>('dates');
  // Once opened, the form stays mounted so going back to the calendar keeps what the guest typed.
  const [formOpened, setFormOpened] = useState(false);
  const [completed, setCompleted] = useState(false);
  const sectionRef = React.useRef<HTMLElement>(null);
  const headingRef = React.useRef<HTMLHeadingElement>(null);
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

  const goToContact = () => {
    setStep('contact');
    setFormOpened(true);
    requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView();
      headingRef.current?.focus({ preventScroll: true });
    });
  };

  const goToDates = () => {
    setStep('dates');
    requestAnimationFrame(() => {
      sectionRef.current?.scrollIntoView();
      calendarRef.current?.querySelector('h3')?.focus({ preventScroll: true });
    });
  };

  const onDates = step === 'dates';

  return (
    <section ref={sectionRef} id="booking" className="bg-tint py-14 lg:py-20">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
          <h2 ref={headingRef} tabIndex={-1} className="text-3xl font-bold leading-tight tracking-tight text-stone-900 outline-none lg:text-[2.75rem]">
            {t(completed ? 'booking.title' : onDates ? 'booking.heading' : 'booking.contact.title')}
          </h2>
          {!completed && <BookingSteps lang={lang} step={step} onDates={goToDates} />}
        </div>

        <div className={completed ? 'mt-8' : 'mt-8 grid gap-6 xl:grid-cols-[minmax(0,1fr)_380px] xl:gap-0 xl:overflow-hidden xl:rounded-xl xl:bg-white'}>
          <div className="-mx-5 min-w-0 sm:mx-0">
            <div ref={calendarRef} hidden={!onDates}>
              <AvailabilityCalendar lang={lang} onRangeSelect={handleRangeSelect} bookingToken={bookingToken} />
            </div>
            {formOpened && (
              <div hidden={onDates}>
                <ReservationForm
                  onSuccess={() => {
                    // The guest may have gone back to the calendar while the request was running.
                    setCompleted(true);
                    setStep('contact');
                  }}
                  onNewReservation={() => {
                    setCompleted(false);
                    setFormOpened(false);
                    window.dispatchEvent(new CustomEvent('reservation-completed'));
                    goToDates();
                  }}
                  onChangeDates={goToDates}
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
            <StaySummary
              lang={lang}
              start={selection.start}
              end={selection.end}
              quote={quote}
              step={step}
              onContinue={goToContact}
              onChangeDates={goToDates}
            />
          )}
        </div>
      </div>

      {!completed && (
        <BookingBar
          lang={lang}
          nightlyPrice={nightlyPrice}
          end={selection.end}
          quote={quote}
          step={step}
          onContinue={goToContact}
        />
      )}
    </section>
  );
}
