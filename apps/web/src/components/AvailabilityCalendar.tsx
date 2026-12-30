'use client';

import React, { useState, useEffect, useRef, memo } from 'react';
import { getTranslations } from '@/i18n/utils';
import { NAP } from '@/lib/business';
import { ChevronLeft, ChevronRight, AlertCircle, Clock3, Loader2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Props {
  lang: string;
  onRangeSelect: (start: string | null, end: string | null) => void;
  /** Admin-issued bypass token — lifts the short-notice and season restrictions. */
  bookingToken?: string | null;
}

// Use memo to prevent unnecessary re-renders
const AvailabilityCalendar = memo(({ lang, onRangeSelect, bookingToken }: Props) => {
  const t = getTranslations(lang as any);
  const [occupiedDates, setOccupiedDates] = useState<any[]>([]);
  const [season, setSeason] = useState({ start: '04-01', end: '09-30' });
  const [seasonRestricted, setSeasonRestricted] = useState(true);
  const [minDaysBeforeArrival, setMinDaysBeforeArrival] = useState(0);
  const [singleNightSurchargePct, setSingleNightSurchargePct] = useState(0);
  const [contactPhone, setContactPhone] = useState<string>(NAP.phone);
  const [loading, setLoading] = useState(true);
  const [selection, setSelection] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showError, setShowError] = useState(false);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  useEffect(() => {
    if (showError) dialogRef.current?.showModal();
  }, [showError]);

  const i18nMonths = t('calendar.months').split(',');
  const i18nDays = t('calendar.days').split(',');

  useEffect(() => {
    const handleRefresh = () => {
      setRefreshTrigger(prev => prev + 1);
      // Reset selection when calendar refreshes from a submission
      setSelection({ start: null, end: null });
      onRangeSelect(null, null);
    };

    window.addEventListener('reservation-completed', handleRefresh);
    return () => window.removeEventListener('reservation-completed', handleRefresh);
  }, [onRangeSelect]);

  useEffect(() => {
    // The token arrives after the first render, so a slow token-less response must not
    // overwrite the one that carries the lifted restrictions.
    let stale = false;
    setLoading(true);
    const url = bookingToken ? `/api/availability?rt=${encodeURIComponent(bookingToken)}` : '/api/availability';
    fetch(url)
      .then(res => res.json())
      .then(json => {
        if (stale) return;
        const data = json as { occupied?: any[], season?: any, seasonRestricted?: boolean, pricePerNight?: number, minDaysBeforeArrival?: number, contactPhone?: string, singleNightSurchargePct?: number };
        setOccupiedDates(data.occupied || []);
        if (data.season) setSeason(data.season);
        setSeasonRestricted(data.seasonRestricted !== false);
        setMinDaysBeforeArrival(typeof data.minDaysBeforeArrival === 'number' ? data.minDaysBeforeArrival : 0);
        setSingleNightSurchargePct(typeof data.singleNightSurchargePct === 'number' ? data.singleNightSurchargePct : 0);
        if (data.contactPhone) setContactPhone(data.contactPhone);
        setLoading(false);
      })
      .catch(() => { if (!stale) setLoading(false); });
    return () => { stale = true; };
  }, [refreshTrigger, bookingToken]);

  // Shift a YYYY-MM-DD string by whole days (UTC, no timezone drift).
  const addDayStr = (dateStr: string, delta: number) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + delta);
    return dt.toISOString().split('T')[0];
  };

  // The calendar picks NIGHTS: each selected day is a night in the property. The parent
  // (booking form / API) works with arrival + departure dates, so translate:
  // arrival = first selected night, departure = day after the LAST selected night.
  const emitSelection = (start: string | null, end: string | null) => {
    if (!start) {
      onRangeSelect(null, null);
      return;
    }
    const lastNight = end || start;
    onRangeSelect(start, addDayStr(lastNight, 1));
  };

  // Click model — selected days are the nights:
  //   1 clicked day  = 1 night  (arrive that day, leave the next morning)
  //   N clicked days = N nights (arrive first day, leave the morning after the last)
  const handleDateClick = (date: string, disabled: boolean) => {
    if (disabled) return;

    let newSelection: { start: string | null; end: string | null };
    if (!selection.start || (selection.start && selection.end)) {
      // Start fresh: a single clicked day is already a valid one-night stay.
      newSelection = { start: date, end: null };
    } else if (date === selection.start) {
      newSelection = { start: null, end: null }; // click the only night again → clear
    } else if (new Date(date) < new Date(selection.start)) {
      newSelection = { start: date, end: null }; // clicked earlier → restart there
    } else {
      // Extend: every day in [start, date] is a night, so all must be free.
      const start = new Date(selection.start);
      const end = new Date(date);
      const current = new Date(start);
      let blocked = false;
      while (current <= end) {
        if (getStatus(current.toISOString().split('T')[0])) {
          blocked = true;
          break;
        }
        current.setDate(current.getDate() + 1);
      }

      if (blocked) {
        setShowError(true);
        newSelection = { start: date, end: null };
      } else {
        newSelection = { start: selection.start, end: date };
      }
    }

    setSelection(newSelection);
    emitSelection(newSelection.start, newSelection.end);
  };

  const isOutOfSeason = (dateStr: string) => {
    const monthDay = dateStr.split('-').slice(1).join('-');
    return monthDay < season.start || monthDay > season.end;
  };

  // Status of the night starting on this day (day in [start, end) = occupied that night).
  // Compare by DATE ONLY (YYYY-MM-DD string), never by full timestamp: a timed Google
  // Calendar event like 2026-08-01T10:00+02:00 → 2026-08-08T11:00+02:00 must occupy the
  // nights of Aug 1–7 (arrival Aug 1, checkout Aug 8). Parsing it as a Date shifted the
  // whole range by a day (Aug 1 came out free, Aug 8 occupied) because midnight-UTC of
  // the cell fell before the event's 08:00-UTC start. Lexicographic compare of the date
  // parts is timezone-proof and works for all-day and timed events alike.
  const getStatus = (dateStr: string) => {
    const found = occupiedDates.find(range => {
      const start = String(range.start).split('T')[0];
      const end = String(range.end).split('T')[0];
      return dateStr >= start && dateStr < end;
    });
    return found ? found.status : null;
  };

  const isSelected = (dateStr: string) => dateStr === selection.start || dateStr === selection.end;
  const isInRange = (dateStr: string) => {
    if (!selection.start || !selection.end) return false;
    const d = new Date(dateStr);
    return d > new Date(selection.start) && d < new Date(selection.end);
  };

  const renderMonth = (year: number, month: number, second = false) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const startingDay = firstDay === 0 ? 6 : firstDay - 1;
    const monthName = i18nMonths[month];

    const days = [];
    for (let i = 0; i < startingDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return (
      <div role="group" aria-labelledby={`month-${year}-${month}`} className={cn("calendar-month min-w-0 overflow-x-auto", second && "hidden md:block")}>
        <h4 id={`month-${year}-${month}`} className="text-center font-semibold mb-3 capitalize text-stone-700 text-sm">{monthName} {year}</h4>
        <div className="grid grid-cols-7 min-w-[308px] text-center text-xs">
          {i18nDays.map((d: string) => <div key={d} className="font-medium text-stone-600 py-1">{d}</div>)}
          {days.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} className="min-h-11"></div>;
            
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            // A day is occupied when a reservation spans it: arrival day through the day
            // before departure. The departure day itself is free (guest leaves that
            // morning), so the next guest can arrive on it.
            const status = getStatus(dateStr);
            const todayStart = new Date(new Date().setHours(0,0,0,0));
            const isPast = new Date(dateStr) < todayStart;
            // Short-notice dates cannot be booked online — the guest has to call.
            const minBookable = new Date(todayStart);
            minBookable.setDate(minBookable.getDate() + minDaysBeforeArrival);
            const tooSoon = !isPast && new Date(dateStr) < minBookable;
            const outOfSeason = seasonRestricted && isOutOfSeason(dateStr);
            const selected = isSelected(dateStr);
            const inRange = isInRange(dateStr);
            const disabled = !!status || isPast || tooSoon || outOfSeason;

            return (
              <button
                type="button"
                key={dateStr}
                disabled={disabled}
                aria-pressed={selected || inRange}
                aria-label={`${new Date(year, month, day).toLocaleDateString(t('common.locale'), { day: 'numeric', month: 'long', year: 'numeric' })}, ${status === 'pending' ? t('calendar.pending') : status ? t('calendar.occupied') : outOfSeason ? t('calendar.outOfSeason') : isPast ? t('calendar.past') : tooSoon ? t('calendar.tooSoon') : t('calendar.free')}`}
                onClick={() => handleDateClick(dateStr, disabled)}
                className={cn(
                  "min-h-11 min-w-11 flex items-center justify-center gap-0.5 rounded border text-xs font-medium transition-all select-none cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-stone-800",
                  status === 'paid' || status === 'confirmed' || status === 'reserved' ? "bg-red-50 text-red-600 border-red-100 cursor-not-allowed line-through" :
                  status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-100 cursor-not-allowed" :
                  isPast || tooSoon || outOfSeason ? "bg-stone-50 text-stone-500 border-transparent cursor-not-allowed" :
                  selected ? "bg-stone-800 text-white border-stone-800 scale-105 z-10 shadow-sm" :
                  inRange ? "bg-stone-200 text-stone-800 border-stone-300" :
                  "bg-stone-100 text-stone-700 border-stone-200 hover:border-stone-400 hover:bg-stone-200"
                )}
                title={status === 'pending' ? t('calendar.pending') : (status ? t('calendar.occupied') : (tooSoon ? t('calendar.tooSoon') : (outOfSeason ? t('calendar.outOfSeason') : '')))}
              >
                {day}
                {status === 'pending' && <Clock3 aria-hidden="true" className="h-3 w-3 shrink-0" />}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));

  return (
    <div className="bg-white p-0.5 sm:p-6 rounded-xl shadow-md border border-stone-100 w-full">
      <div className="flex justify-between items-center mb-6">
        <button type="button" onClick={prevMonth} aria-label={t('booking.prevMonth')} className="p-2 hover:bg-stone-100 rounded-full transition-colors disabled:opacity-30">
          <ChevronLeft className="h-6 w-6 text-stone-600" />
        </button>
        <h3 tabIndex={-1} className="text-xl font-bold text-stone-800 text-center">{t('booking.checkAvailability')}</h3>
        <button type="button" onClick={nextMonth} aria-label={t('booking.nextMonth')} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
          <ChevronRight className="h-6 w-6 text-stone-600" />
        </button>
      </div>
      
      <p className="text-stone-500 text-sm text-center mb-6">{t('booking.calendarHelp')}</p>

      {!loading && minDaysBeforeArrival > 0 && (
        <p className="text-stone-500 text-xs text-center -mt-4 mb-3">
          {t('booking.phoneNotice').split('{phone}')[0].replace('{days}', String(minDaysBeforeArrival))}
          <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="font-semibold text-stone-700 hover:underline whitespace-nowrap">{contactPhone}</a>
          {t('booking.phoneNotice').split('{phone}')[1] || ''}
        </p>
      )}

      {!loading && singleNightSurchargePct > 0 && (
        <p className="text-amber-600 text-xs text-center -mt-1 mb-6">
          {t('booking.singleNightNotice').replace('{pct}', String(singleNightSurchargePct))}
        </p>
      )}

      {loading ? (
        <div className="flex justify-center items-center h-48">
          <Loader2 className="animate-spin h-8 w-8 text-stone-800" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
          {renderMonth(currentDate.getFullYear(), currentDate.getMonth())}
          {renderMonth(
            currentDate.getMonth() === 11 ? currentDate.getFullYear() + 1 : currentDate.getFullYear(),
            (currentDate.getMonth() + 1) % 12,
            true
          )}
        </div>
      )}

      {/* Legend */}
      <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs">
        <div className="flex items-center"><div className="w-3 h-3 bg-stone-100 border border-stone-200 rounded mr-1"></div><span>{t('calendar.free')}</span></div>
        <div className="flex items-center"><div className="w-3 h-3 bg-red-100 border border-red-200 rounded mr-1"></div><span className="line-through">{t('calendar.occupied')}</span></div>
        <div className="flex items-center"><Clock3 aria-hidden="true" className="w-3 h-3 text-amber-700 mr-1" /><span>{t('calendar.pending')}</span></div>
        <div className="flex items-center"><div className="w-3 h-3 bg-stone-800 rounded mr-1"></div><span>{t('calendar.selection')}</span></div>
      </div>


      <dialog
        ref={dialogRef}
        aria-labelledby="calendar-error-title"
        aria-describedby="calendar-error-description"
        onClose={() => setShowError(false)}
        onClick={e => { if (e.target === e.currentTarget) dialogRef.current?.close(); }}
        className="fixed inset-0 m-auto z-[100] w-[calc(100%-2rem)] max-w-sm rounded-2xl p-0 shadow-2xl backdrop:bg-stone-900/40 backdrop:backdrop-blur-sm"
      >
        <div className="bg-white p-8">
          <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-6 mx-auto">
            <AlertCircle aria-hidden="true" className="h-6 w-6 text-red-600" />
          </div>
          <h4 id="calendar-error-title" className="text-xl font-bold text-stone-900 text-center mb-2">{t('calendar.alert')}</h4>
          <p id="calendar-error-description" className="text-stone-600 text-center mb-8">{t('booking.occupiedRangeError')}</p>
          <button type="button" autoFocus onClick={() => dialogRef.current?.close()} className="w-full bg-stone-800 text-white py-3 rounded-xl font-bold hover:bg-stone-700 transition-colors shadow-lg">
            {t('calendar.understand')}
          </button>
        </div>
      </dialog>
    </div>
  );
});

AvailabilityCalendar.displayName = 'AvailabilityCalendar';

export default AvailabilityCalendar;
