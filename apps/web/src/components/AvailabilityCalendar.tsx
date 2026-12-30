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

const toDayStr = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const statusOn = (occupied: any[], day: string) =>
  occupied.find(range => day >= String(range.start).split('T')[0] && day < String(range.end).split('T')[0])?.status ?? null;

const inSeason = (season: { start: string; end: string }, day: string) => {
  const monthDay = day.slice(5);
  return monthDay >= season.start && monthDay <= season.end;
};

/** First day of the month holding the nearest bookable night; the current month if there is none within two years. */
function firstFreeMonth({ occupied, season, leadDays }: { occupied: any[]; season: { start: string; end: string } | null; leadDays: number }) {
  const today = new Date();
  for (let i = leadDays; i < 730; i++) {
    const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i);
    const day = toDayStr(d);
    if ((!season || inSeason(season, day)) && !statusOn(occupied, day)) return new Date(d.getFullYear(), d.getMonth(), 1);
  }
  return new Date(today.getFullYear(), today.getMonth(), 1);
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
  const navigated = useRef(false);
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
        const nextSeason = data.season || { start: '04-01', end: '09-30' };
        setSeason(nextSeason);
        setSeasonRestricted(data.seasonRestricted !== false);
        setMinDaysBeforeArrival(typeof data.minDaysBeforeArrival === 'number' ? data.minDaysBeforeArrival : 0);
        setSingleNightSurchargePct(typeof data.singleNightSurchargePct === 'number' ? data.singleNightSurchargePct : 0);
        if (data.contactPhone) setContactPhone(data.contactPhone);
        // Open on the first month that still has a free night, unless the guest already browsed.
        if (!navigated.current) {
          setCurrentDate(firstFreeMonth({
            occupied: data.occupied || [],
            season: data.seasonRestricted !== false ? nextSeason : null,
            leadDays: data.minDaysBeforeArrival || 0,
          }));
        }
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

  const isOutOfSeason = (dateStr: string) => !inSeason(season, dateStr);

  // Status of the night starting on this day (day in [start, end) = occupied that night).
  // Compare by DATE ONLY (YYYY-MM-DD string), never by full timestamp: a timed Google
  // Calendar event like 2026-08-01T10:00+02:00 → 2026-08-08T11:00+02:00 must occupy the
  // nights of Aug 1–7 (arrival Aug 1, checkout Aug 8). Parsing it as a Date shifted the
  // whole range by a day (Aug 1 came out free, Aug 8 occupied) because midnight-UTC of
  // the cell fell before the event's 08:00-UTC start. Lexicographic compare of the date
  // parts is timezone-proof and works for all-day and timed events alike.
  const getStatus = (dateStr: string) => statusOn(occupiedDates, dateStr);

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
        <h4 id={`month-${year}-${month}`} className="mb-3 text-center text-lg font-bold capitalize text-stone-900">{monthName} {year}</h4>
        <div className="grid min-w-[308px] grid-cols-7 text-center min-[360px]:gap-[3px]">
          {i18nDays.map((d: string) => <div key={d} className="py-1 text-sm text-stone-500">{d}</div>)}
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
                  "flex min-h-11 min-w-11 select-none items-center justify-center gap-0.5 rounded-[3px] border text-base font-medium transition-colors lg:min-h-12",
                  status === 'pending' ? "cursor-not-allowed border-due-line/40 bg-due-soft text-due" :
                  status ? "cursor-not-allowed border-transparent bg-stone-100 text-stone-500 line-through" :
                  isPast || tooSoon || outOfSeason ? "cursor-not-allowed border-transparent bg-white text-stone-400" :
                  selected || inRange ? "cursor-pointer border-brand bg-brand font-bold text-white" :
                  "cursor-pointer border-stone-200 bg-white text-stone-900 hover:border-brand hover:bg-tint"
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

  const shiftMonth = (delta: number) => {
    navigated.current = true;
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + delta, 1));
  };
  const now = new Date();
  const atCurrentMonth = currentDate.getFullYear() === now.getFullYear() && currentDate.getMonth() === now.getMonth();

  const genitiveMonths = t('booking.seasonMonths').split(',');
  const seasonEdge = (monthDay: string) => genitiveMonths[Number(monthDay.slice(0, 2)) - 1];
  const phoneNotice = t('booking.phoneNotice').replace('{days}', String(minDaysBeforeArrival)).split('{phone}');
  const navButton = "flex h-12 w-12 shrink-0 items-center justify-center rounded-md border border-stone-300 bg-white text-brand hover:bg-tint disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="w-full rounded-xl bg-white px-0.5 py-5 min-[360px]:px-3 sm:p-7">
      <div className="mb-6 flex items-center justify-between gap-3 px-2 sm:px-0">
        <button type="button" onClick={() => shiftMonth(-1)} disabled={atCurrentMonth} aria-label={t('booking.prevMonth')} className={navButton}>
          <ChevronLeft aria-hidden="true" className="h-6 w-6" />
        </button>
        <div className="text-center">
          <h3 tabIndex={-1} className="text-xl font-bold text-stone-900 outline-none">{t('booking.checkAvailability')}</h3>
          <p className="mt-1 text-stone-500">{t('booking.pickNights')}</p>
        </div>
        <button type="button" onClick={() => shiftMonth(1)} aria-label={t('booking.nextMonth')} className={navButton}>
          <ChevronRight aria-hidden="true" className="h-6 w-6" />
        </button>
      </div>

      {loading ? (
        <div className="flex h-80 items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-brand" />
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-6">
          {renderMonth(currentDate.getFullYear(), currentDate.getMonth())}
          {renderMonth(
            currentDate.getMonth() === 11 ? currentDate.getFullYear() + 1 : currentDate.getFullYear(),
            (currentDate.getMonth() + 1) % 12,
            true
          )}
        </div>
      )}

      <div className="mt-6 flex flex-wrap gap-x-5 gap-y-2 px-2 text-stone-600 sm:px-0">
        <div className="flex items-center gap-2"><span aria-hidden="true" className="h-5 w-5 rounded-[3px] border border-stone-300 bg-white" />{t('calendar.free')}</div>
        <div className="flex items-center gap-2"><span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-[3px] bg-stone-100 text-xs line-through">8</span>{t('calendar.occupied')}</div>
        <div className="flex items-center gap-2"><span aria-hidden="true" className="flex h-5 w-5 items-center justify-center rounded-[3px] bg-due-soft text-due"><Clock3 className="h-3 w-3" /></span>{t('calendar.pending')}</div>
        <div className="flex items-center gap-2"><span aria-hidden="true" className="h-5 w-5 rounded-[3px] bg-brand" />{t('calendar.selection')}</div>
      </div>

      {!loading && (
        <div className="mt-5 max-w-[75ch] space-y-1.5 border-t border-stone-200 px-2 pt-5 text-stone-600 sm:px-0">
          {seasonRestricted && (
            <p>{t('booking.season').replace('{start}', seasonEdge(season.start)).replace('{end}', seasonEdge(season.end))}</p>
          )}
          {minDaysBeforeArrival > 0 && (
            <p>
              {phoneNotice[0]}
              <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="whitespace-nowrap font-semibold text-brand underline underline-offset-4">{contactPhone}</a>
              {phoneNotice[1] || ''}
            </p>
          )}
          {singleNightSurchargePct > 0 && (
            <p>{t('booking.singleNightNotice').replace('{pct}', String(singleNightSurchargePct))}</p>
          )}
        </div>
      )}

      <dialog
        ref={dialogRef}
        aria-labelledby="calendar-error-title"
        aria-describedby="calendar-error-description"
        onClose={() => setShowError(false)}
        onClick={e => { if (e.target === e.currentTarget) dialogRef.current?.close(); }}
        className="fixed inset-0 m-auto z-[100] w-[calc(100%-2rem)] max-w-sm rounded-xl p-0 shadow-2xl backdrop:bg-stone-900/50"
      >
        <div className="bg-white p-8">
          <AlertCircle aria-hidden="true" className="mx-auto mb-4 h-8 w-8 text-red-700" />
          <h4 id="calendar-error-title" className="text-xl font-bold text-stone-900 text-center mb-2">{t('calendar.alert')}</h4>
          <p id="calendar-error-description" className="text-stone-600 text-center mb-8">{t('booking.occupiedRangeError')}</p>
          <button type="button" autoFocus onClick={() => dialogRef.current?.close()} className="btn btn-primary w-full">
            {t('calendar.understand')}
          </button>
        </div>
      </dialog>
    </div>
  );
});

AvailabilityCalendar.displayName = 'AvailabilityCalendar';

export default AvailabilityCalendar;
