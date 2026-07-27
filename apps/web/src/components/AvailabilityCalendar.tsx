'use client';

import React, { useState, useEffect, memo } from 'react';
import { getTranslations } from '@/i18n/utils';
import { NAP } from '@/lib/business';
import { ChevronLeft, ChevronRight, AlertCircle, Loader2 } from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

interface Props {
  lang: string;
  onRangeSelect: (start: string | null, end: string | null) => void;
  /** Admin-issued bypass token — lifts the short-notice booking restriction. */
  bookingToken?: string | null;
}

// Use memo to prevent unnecessary re-renders
const AvailabilityCalendar = memo(({ lang, onRangeSelect, bookingToken }: Props) => {
  const t = getTranslations(lang as any);
  const [occupiedDates, setOccupiedDates] = useState<any[]>([]);
  const [season, setSeason] = useState({ start: '04-01', end: '09-30' });
  const [minDaysBeforeArrival, setMinDaysBeforeArrival] = useState(0);
  const [contactPhone, setContactPhone] = useState<string>(NAP.phone);
  const [loading, setLoading] = useState(true);
  const [selection, setSelection] = useState<{ start: string | null; end: string | null }>({ start: null, end: null });
  const [currentDate, setCurrentDate] = useState(new Date());
  const [showError, setShowError] = useState(false);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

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
    setLoading(true);
    const url = bookingToken ? `/api/availability?rt=${encodeURIComponent(bookingToken)}` : '/api/availability';
    fetch(url)
      .then(res => res.json())
      .then(json => {
        const data = json as { occupied?: any[], season?: any, pricePerNight?: number, minDaysBeforeArrival?: number, contactPhone?: string };
        setOccupiedDates(data.occupied || []);
        if (data.season) setSeason(data.season);
        setMinDaysBeforeArrival(typeof data.minDaysBeforeArrival === 'number' ? data.minDaysBeforeArrival : 0);
        if (data.contactPhone) setContactPhone(data.contactPhone);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [refreshTrigger, bookingToken]);

  // `blockedAsStart` = the night starting this day is occupied (or the day is past /
  // too soon / out of season), so a stay cannot BEGIN here. It can still be a check-out
  // day though: you leave on the morning someone else checks in that afternoon.
  const handleDateClick = (date: string, blockedAsStart: boolean) => {
    const { start, end } = selection;
    const choosingCheckout = !!start && !end && new Date(date) > new Date(start);

    // A blocked day may only be clicked as a check-out (departure), never as an arrival.
    if (blockedAsStart && !choosingCheckout) return;

    let newSelection;
    if (!start || (start && end)) {
      newSelection = { start: date, end: null };
    } else if (new Date(date) < new Date(start)) {
      newSelection = { start: date, end: null };
    } else if (date === start) {
      newSelection = { start: null, end: null };
    } else {
      // Only the nights actually slept in must be free: [start, date). The check-out
      // day's own night is NOT part of the stay, so it may be someone else's arrival.
      const startD = new Date(start);
      const endD = new Date(date);
      const current = new Date(startD);
      let blocked = false;
      while (current < endD) {
        if (getStatus(current.toISOString().split('T')[0])) {
          blocked = true;
          break;
        }
        current.setDate(current.getDate() + 1);
      }

      if (blocked) {
        setShowError(true);
        // Restart from the clicked day only if a stay could begin there.
        newSelection = blockedAsStart ? { start: null, end: null } : { start: date, end: null };
      } else {
        newSelection = { start, end: date };
      }
    }

    setSelection(newSelection);
    onRangeSelect(newSelection.start, newSelection.end);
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

  // Shift a YYYY-MM-DD string by whole days in UTC (no timezone drift).
  const shiftDay = (dateStr: string, delta: number) => {
    const [y, m, d] = dateStr.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    dt.setUTCDate(dt.getUTCDate() + delta);
    return dt.toISOString().split('T')[0];
  };

  // Status of the night that ENDS on this morning (i.e. the previous day's night).
  // Used to paint the departure/check-out day's first half.
  const getNightBeforeStatus = (dateStr: string) => getStatus(shiftDay(dateStr, -1));

  // Fill colour per night status; nights render as diagonal halves so a stay
  // 17–19 shows the 17th's second half, the 18th full and the 19th's first half.
  const fillColor = (status: string | null) =>
    status === 'pending' ? '#fef3c7' : status ? '#fee2e2' : null;

  const isSelected = (dateStr: string) => dateStr === selection.start || dateStr === selection.end;
  const isInRange = (dateStr: string) => {
    if (!selection.start || !selection.end) return false;
    const d = new Date(dateStr);
    return d > new Date(selection.start) && d < new Date(selection.end);
  };

  const renderMonth = (year: number, month: number) => {
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const firstDay = new Date(year, month, 1).getDay();
    const startingDay = firstDay === 0 ? 6 : firstDay - 1;
    const monthName = i18nMonths[month];

    const days = [];
    for (let i = 0; i < startingDay; i++) days.push(null);
    for (let i = 1; i <= daysInMonth; i++) days.push(i);

    return (
      <div className="calendar-month">
        <h4 className="text-center font-semibold mb-3 capitalize text-stone-700 text-sm">{monthName} {year}</h4>
        <div className="grid grid-cols-7 gap-0.5 sm:gap-1 text-center text-xs">
          {i18nDays.map((d: string) => <div key={d} className="font-medium text-stone-600 py-1">{d}</div>)}
          {days.map((day, idx) => {
            if (day === null) return <div key={`empty-${idx}`} className="h-9"></div>;
            
            const dateStr = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
            const statusHere = getStatus(dateStr);       // night starting today (afternoon → this day's right half)
            const statusBefore = getNightBeforeStatus(dateStr); // night ending this morning (→ this day's left half)
            const todayStart = new Date(new Date().setHours(0,0,0,0));
            const isPast = new Date(dateStr) < todayStart;
            // Short-notice dates cannot be booked online — the guest has to call.
            const minBookable = new Date(todayStart);
            minBookable.setDate(minBookable.getDate() + minDaysBeforeArrival);
            const tooSoon = !isPast && new Date(dateStr) < minBookable;
            const outOfSeason = isOutOfSeason(dateStr);
            const selected = isSelected(dateStr);
            const inRange = isInRange(dateStr);
            // Only the night starting today blocks starting a stay here; a check-out
            // morning (statusBefore only) stays selectable as a new arrival day.
            const disabled = !!statusHere || isPast || tooSoon || outOfSeason;
            // While picking the departure, an occupied ARRIVAL day (its morning free,
            // statusBefore empty) is a valid check-out — the guest leaves that morning.
            const pickingDeparture = !!selection.start && !selection.end;
            const checkoutCandidate = pickingDeparture && dateStr > selection.start! && !isPast && !statusBefore;

            const cHere = fillColor(statusHere);
            const cBefore = fillColor(statusBefore);

            let cellClass: string;
            let cellStyle: React.CSSProperties | undefined;

            if (selected) {
              cellClass = "bg-stone-800 text-white border-stone-800 scale-105 z-10 shadow-sm";
            } else if (inRange) {
              cellClass = "bg-stone-200 text-stone-800 border-stone-300";
            } else if (isPast) {
              // Past days are greyed out entirely (occupancy in the past is irrelevant),
              // so a past check-out day never looks bookable.
              cellClass = "bg-stone-50 text-stone-400 border-transparent cursor-not-allowed";
            } else if (cHere && cBefore) {
              // Both nights occupied → full fill (split diagonally if the two differ).
              cellStyle = { background: cHere === cBefore ? cHere : `linear-gradient(135deg, ${cBefore} 50%, ${cHere} 50%)` };
              cellClass = "text-stone-500 border-transparent cursor-not-allowed";
            } else if (cHere) {
              // Arrival day → occupied from the afternoon (lower-right diagonal half).
              // Clickable as a check-out while a departure is being picked (free morning).
              cellStyle = { background: `linear-gradient(135deg, transparent 50%, ${cHere} 50%)` };
              cellClass = checkoutCandidate
                ? "text-stone-500 border-transparent hover:border-stone-400"
                : "text-stone-500 border-transparent cursor-not-allowed";
            } else if (cBefore) {
              // Check-out morning → occupied left half. Bookable as a new arrival UNLESS
              // it is too soon (within the min-lead window) or out of season — then keep
              // the fill for info but make clear it is not selectable.
              cellStyle = { background: `linear-gradient(135deg, ${cBefore} 50%, transparent 50%)` };
              cellClass = (tooSoon || outOfSeason)
                ? "text-stone-400 border-transparent cursor-not-allowed"
                : "text-stone-700 border-stone-200 hover:border-stone-400";
            } else if (tooSoon || outOfSeason) {
              cellClass = "bg-stone-50 text-stone-500 border-transparent cursor-not-allowed";
            } else {
              cellClass = "bg-stone-100 text-stone-700 border-stone-200 hover:border-stone-400 hover:bg-stone-200";
            }

            const occupied = !!statusHere || !!statusBefore;
            const isPending = statusHere === 'pending' || statusBefore === 'pending';

            return (
              <div
                key={dateStr}
                onClick={() => handleDateClick(dateStr, disabled)}
                style={cellStyle}
                className={cn(
                  "h-9 flex items-center justify-center rounded border text-[11px] font-medium transition-all select-none cursor-pointer",
                  cellClass
                )}
                title={occupied ? (isPending ? t('calendar.pending') : t('calendar.occupied')) : (tooSoon ? t('calendar.tooSoon') : (outOfSeason ? t('calendar.outOfSeason') : ''))}
              >
                {day}
              </div>
            );
          })}
        </div>
      </div>
    );
  };

  const nextMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  const prevMonth = () => setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));

  return (
    <div className="bg-white p-3 sm:p-6 rounded-xl shadow-md border border-stone-100 w-full">
      <div className="flex justify-between items-center mb-6">
        <button type="button" onClick={prevMonth} aria-label={t('booking.prevMonth')} className="p-2 hover:bg-stone-100 rounded-full transition-colors disabled:opacity-30">
          <ChevronLeft className="h-6 w-6 text-stone-600" />
        </button>
        <h3 className="text-xl font-bold text-stone-800 text-center">{t('booking.checkAvailability')}</h3>
        <button type="button" onClick={nextMonth} aria-label={t('booking.nextMonth')} className="p-2 hover:bg-stone-100 rounded-full transition-colors">
          <ChevronRight className="h-6 w-6 text-stone-600" />
        </button>
      </div>
      
      <p className="text-stone-500 text-sm text-center mb-6">{t('booking.calendarHelp')}</p>

      {!loading && minDaysBeforeArrival > 0 && (
        <p className="text-stone-500 text-xs text-center -mt-4 mb-6">
          {t('booking.phoneNotice').split('{phone}')[0].replace('{days}', String(minDaysBeforeArrival))}
          <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="font-semibold text-stone-700 hover:underline whitespace-nowrap">{contactPhone}</a>
          {t('booking.phoneNotice').split('{phone}')[1] || ''}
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
            (currentDate.getMonth() + 1) % 12
          )}
        </div>
      )}

      {/* Legend */}
      <div className="mt-6 flex flex-wrap justify-center gap-4 text-xs">
        <div className="flex items-center"><div className="w-3 h-3 bg-stone-100 border border-stone-200 rounded mr-1"></div><span>{t('calendar.free')}</span></div>
        <div className="flex items-center"><div className="w-3 h-3 bg-red-100 border border-red-200 rounded mr-1"></div><span>{t('calendar.occupied')}</span></div>
        <div className="flex items-center"><div className="w-3 h-3 bg-amber-100 border border-amber-200 rounded mr-1"></div><span>{t('calendar.pending')}</span></div>
        <div className="flex items-center"><div className="w-3 h-3 bg-stone-800 rounded mr-1"></div><span>{t('calendar.selection')}</span></div>
      </div>

      {/* Error Modal */}
      {showError && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={() => setShowError(false)}></div>
          <div className="bg-white rounded-2xl p-8 max-w-sm w-full relative z-10 shadow-2xl">
            <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center mb-6 mx-auto">
              <AlertCircle className="h-6 w-6 text-red-600" />
            </div>
            <h4 className="text-xl font-bold text-stone-900 text-center mb-2">{t('calendar.alert')}</h4>
            <p className="text-stone-600 text-center mb-8">{t('booking.occupiedRangeError')}</p>
            <button onClick={() => setShowError(false)} className="w-full bg-stone-800 text-white py-3 rounded-xl font-bold hover:bg-stone-700 transition-colors shadow-lg">
              {t('calendar.understand')}
            </button>
          </div>
        </div>
      )}
    </div>
  );
});

AvailabilityCalendar.displayName = 'AvailabilityCalendar';

export default AvailabilityCalendar;
