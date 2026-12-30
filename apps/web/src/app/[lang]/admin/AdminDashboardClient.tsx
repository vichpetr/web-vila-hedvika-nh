'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';
import { canSendThankYou, getPaymentDeadline, addDays, PAYMENT_REMINDER_DAYS_BEFORE_CANCEL, MAX_GUESTS } from '@vila-hedvika/shared';
import StatusBadge from '@/components/StatusBadge';
import { Heart, Plus, Link2, Loader2 } from 'lucide-react';
import AdminDialog from './AdminDialog';
import AdminHeading from './AdminHeading';
import SeasonGrid from './SeasonGrid';

const EMPTY_NEW_RESERVATION = { firstName: '', lastName: '', email: '', phone: '', guests: '', dateFrom: '', dateTo: '', lang: 'cs' };

interface EditState {
  id: number;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  /** Held as a string so the select can start empty on older reservations (guests = NULL). */
  guests: string;
  dateFrom: string;
  dateTo: string;
  /** Empty = unknown, e-mails go out in both languages. */
  lang: string;
}

const GUEST_OPTIONS = Array.from({ length: MAX_GUESTS }, (_, i) => String(i + 1));

/** YYYY-MM-DD in the admin's local timezone (en-CA formats exactly like that). */
const localDateStr = (d: Date = new Date()) => d.toLocaleDateString('en-CA');

const nextDayStr = (dateStr: string) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return localDateStr(d);
};

type Filter = 'all' | 'upcoming' | 'unpaid' | 'past' | 'cancelled';

const FILTERS: Record<'overview' | 'list', Filter[]> = {
  overview: ['upcoming', 'unpaid', 'past', 'cancelled'],
  list: ['all', 'upcoming', 'unpaid', 'past', 'cancelled'],
};

/** Empty string = open end; both empty = no date filter. */
interface Period { from: string; to: string }
const ALL_TIME: Period = { from: '', to: '' };
const yearPeriod = (year: string): Period => ({ from: `${year}-01-01`, to: `${year}-12-31` });

const OVERVIEW_ROWS = 5;

interface Props {
  /** Ordered by arrival, soonest first. */
  reservations: any[];
  lang: string;
  view: 'overview' | 'list';
  paymentDueDays: number;
  season: { start: string; end: string };
  checkTimes: { checkin: string; checkout: string };
  today: string;
  unmatchedPayments?: { id: number; amount: number; date: string }[];
}

export default function AdminDashboardClient({ reservations: initialReservations, lang, view, paymentDueDays, season, checkTimes, today, unmatchedPayments = [] }: Props) {
  const t = getTranslations(lang as any);
  const [reservations, setReservations] = useState(initialReservations);
  const [isSending, setIsSending] = useState<number | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newReservation, setNewReservation] = useState(EMPTY_NEW_RESERVATION);
  const [isCreating, setIsCreating] = useState(false);
  const [linkMessage, setLinkMessage] = useState<string | null>(null);
  const [editReservation, setEditReservation] = useState<EditState | null>(null);
  const [notifyGuest, setNotifyGuest] = useState(true);
  const [isEditing, setIsEditing] = useState(false);
  const [filter, setFilter] = useState<Filter>(view === 'list' ? 'all' : 'upcoming');
  const [period, setPeriod] = useState<Period>(view === 'list' ? yearPeriod(today.slice(0, 4)) : ALL_TIME);
  const [statusChange, setStatusChange] = useState<{ reservation: any; status: string } | null>(null);
  const router = useRouter();

  // Human-readable "when does this unpaid reservation get its reminder / auto-cancel"
  // for the tooltip on a reserved badge. Mirrors the payment-lifecycle cron exactly:
  // deadline = arrival − paymentDueDays, reminder = deadline − 2 days. Short-notice
  // bookings are exempt from auto-cancel, so they get a different message.
  const paymentTooltip = (res: any): string => {
    const fmt = (s: string) => new Date(`${s}T00:00:00`).toLocaleDateString(t('common.locale'));
    if (res.exempt_from_auto_cancel) return t('admin.paymentInfo.exempt');
    const dateFrom = (res.date_from || '').split('T')[0];
    const deadline = getPaymentDeadline(dateFrom, paymentDueDays);
    const reminderDate = addDays(deadline, -PAYMENT_REMINDER_DAYS_BEFORE_CANCEL);
    const reminderLine = res.payment_reminder_sent
      ? t('admin.paymentInfo.reminderSent')
      : t('admin.paymentInfo.reminder').replace('{date}', fmt(reminderDate));
    const cancelLine = t('admin.paymentInfo.cancel').replace('{date}', fmt(deadline));
    return `${reminderLine}\n${cancelLine}`;
  };

  // Sync state when props change (after router.refresh())
  React.useEffect(() => {
    setReservations(initialReservations);
  }, [initialReservations]);

  const handleStatusChange = async (id: number, status: string) => {
    // Optimistic update
    const previousReservations = [...reservations];
    setReservations(prev => prev.map(r => r.id === id ? { ...r, status } : r));

    try {
      const response = await fetch('/api/admin/update-reservation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id, status })
      });
      if (response.ok) {
        router.refresh();
      } else {
        const data = await response.json() as { error?: string };
        setReservations(previousReservations); // Rollback
        toast(data.error || t('admin.settings.saveError'), 'error');
      }
    } catch (err) {
      setReservations(previousReservations); // Rollback
      toast(t('admin.connectionError'), 'error');
    }
  };

  const handleSendThankYou = async (id: number) => {
    setIsSending(id);
    try {
      const response = await fetch('/api/admin/send-thank-you', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id })
      });
      if (response.ok) {
        toast(t('admin.emailSent'), 'success');
        router.refresh();
      } else {
        const data = await response.json().catch(() => ({})) as { message?: string };
        toast(data.message || t('admin.emailError'), 'error');
      }
    } catch (err) {
      toast(t('admin.connectionError'), 'error');
    } finally {
      setIsSending(null);
    }
  };

  const handleCreateReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsCreating(true);
    try {
      const response = await fetch('/api/booking', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(newReservation)
      });
      if (response.ok) {
        toast(t('admin.newReservation.success'), 'success');
        setShowNewModal(false);
        setNewReservation(EMPTY_NEW_RESERVATION);
        router.refresh();
      } else {
        const data = await response.json() as { message?: string };
        toast(data.message || t('admin.settings.saveError'), 'error');
      }
    } catch (err) {
      toast(t('admin.connectionError'), 'error');
    } finally {
      setIsCreating(false);
    }
  };

  const openEdit = (res: any) => {
    setNotifyGuest(true);
    setEditReservation({
      id: res.id,
      firstName: res.first_name,
      lastName: res.last_name,
      email: res.email,
      phone: res.phone,
      guests: res.guests != null ? String(res.guests) : '',
      dateFrom: (res.date_from || '').split('T')[0],
      dateTo: (res.date_to || '').split('T')[0],
      lang: res.lang || '',
    });
  };

  const handleEditReservation = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editReservation) return;
    setIsEditing(true);
    try {
      const response = await fetch('/api/admin/edit-reservation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...editReservation, lang: editReservation.lang || undefined, notify: notifyGuest })
      });
      if (response.ok) {
        toast(t('admin.editReservation.success'), 'success');
        setEditReservation(null);
        router.refresh();
      } else {
        const data = await response.json().catch(() => ({})) as { message?: string };
        toast(data.message || t('admin.settings.saveError'), 'error');
      }
    } catch (err) {
      toast(t('admin.connectionError'), 'error');
    } finally {
      setIsEditing(false);
    }
  };

  const handleCopyBookingLink = async () => {
    setLinkMessage(null);
    try {
      const response = await fetch('/api/admin/booking-link', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lang })
      });
      if (!response.ok) throw new Error('request failed');
      const data = await response.json() as { url: string };
      await navigator.clipboard.writeText(data.url);
      setLinkMessage(t('admin.bookingLink.copied'));
      setTimeout(() => setLinkMessage(null), 6000);
    } catch (err) {
      setLinkMessage(t('admin.bookingLink.error'));
    }
  };

  const inputClass = 'field';
  const locale = t('common.locale');
  const day = (value: string) => (value || '').slice(0, 10);
  const at = (value: string) => new Date(`${day(value)}T00:00:00`);
  const shortDate = (value: string) => at(value).toLocaleDateString(locale, { day: 'numeric', month: 'numeric', ...(day(value).slice(0, 4) !== today.slice(0, 4) ? { year: 'numeric' } : {}) });
  const weekday = (value: string) => at(value).toLocaleDateString(locale, { weekday: 'short' });
  const longDate = (value: string) => at(value).toLocaleDateString(locale, { weekday: 'long', day: 'numeric', month: 'long' });
  const money = (value: number | null) => `${(value ?? 0).toLocaleString(locale)} ${t('common.currency')}`;
  const plural = (word: 'night' | 'person', n: number) => `${n} ${t(`common.${word}.${n === 1 ? '1' : n < 5 ? '2_4' : '5_plus'}` as any)}`;
  const nightsOf = (res: any) => Math.round((at(res.date_to).getTime() - at(res.date_from).getTime()) / 86400000);
  const nameOf = (res: any) => `${res.first_name} ${res.last_name}`;
  const termOf = (res: any) => `${day(res.date_from).slice(0, 4) === day(res.date_to).slice(0, 4) ? at(res.date_from).toLocaleDateString(locale, { day: 'numeric', month: 'numeric' }) : shortDate(res.date_from)} – ${shortDate(res.date_to)}`;
  const telOf = (res: any) => `tel:${String(res.phone || '').replace(/\s/g, '')}`;

  const active = reservations.filter(r => r.status !== 'cancelled' && day(r.date_to) >= today);
  // A stay belongs to the period when any part of it does, so New Year's stays show in both years.
  const inPeriod = (r: any) => (!period.from || day(r.date_to) >= period.from) && (!period.to || day(r.date_from) <= period.to);
  const lists: Record<Filter, any[]> = {
    all: reservations.filter(inPeriod).reverse(),
    upcoming: active.filter(inPeriod),
    unpaid: active.filter(r => r.status === 'reserved' && inPeriod(r)),
    past: reservations.filter(r => r.status !== 'cancelled' && day(r.date_to) < today && inPeriod(r)).reverse(),
    cancelled: reservations.filter(r => r.status === 'cancelled' && inPeriod(r)).reverse(),
  };
  const years = [...new Set([today.slice(0, 4), ...reservations.flatMap(r => [day(r.date_from).slice(0, 4), day(r.date_to).slice(0, 4)])])].filter(Boolean).sort().reverse();
  const periodYear = years.find(y => yearPeriod(y).from === period.from && yearPeriod(y).to === period.to);
  const hasPeriod = !!(period.from || period.to);
  const hiddenUpcoming = active.length - lists.upcoming.length;
  const next = active[0];
  const rows = view === 'overview' ? lists[filter].slice(0, OVERVIEW_ROWS) : lists[filter];

  const confirmStatusChange = () => {
    if (!statusChange) return;
    handleStatusChange(statusChange.reservation.id, statusChange.status);
    setStatusChange(null);
  };
  const confirmTexts = statusChange && {
    paid: [t('admin.confirm.paidTitle'), t('admin.confirm.paidText').replace('{name}', nameOf(statusChange.reservation))],
    cancelled: [t('admin.confirm.cancelTitle'), t('admin.confirm.cancelText').replace('{dates}', termOf(statusChange.reservation))],
    reserved: [t('admin.confirm.reservedTitle'), t('admin.confirm.reservedText')],
  }[statusChange.status as 'paid' | 'cancelled' | 'reserved'];

  return (
    <div>
      <AdminHeading title={view === 'overview' ? t('admin.nav.overview') : t('admin.tabs.reservations')} note={view === 'overview' ? longDate(today) : undefined}>
        <div className="flex flex-wrap items-center gap-2.5">
          <button type="button" onClick={handleCopyBookingLink} className="btn btn-outline">
            <Link2 aria-hidden="true" className="h-4 w-4" /> {t('admin.bookingLink')}
          </button>
          <button type="button" onClick={() => setShowNewModal(true)} className="btn btn-primary">
            <Plus aria-hidden="true" className="h-4 w-4" /> {t('admin.newReservation')}
          </button>
        </div>
      </AdminHeading>
      {linkMessage && <p role="status" className="panel mb-5 px-4 py-3 text-stone-900">{linkMessage}</p>}

      {showNewModal && (
        <AdminDialog title={t('admin.newReservation.title')} note={t('admin.newReservation.note')} closeLabel={t('admin.newReservation.cancel')} onClose={() => setShowNewModal(false)}>
          <form onSubmit={handleCreateReservation} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.firstName')} *</label>
              <input type="text" required value={newReservation.firstName} onChange={e => setNewReservation(p => ({ ...p, firstName: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.lastName')} *</label>
              <input type="text" required value={newReservation.lastName} onChange={e => setNewReservation(p => ({ ...p, lastName: e.target.value }))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.email')} *</label>
            <input type="email" required value={newReservation.email} onChange={e => setNewReservation(p => ({ ...p, email: e.target.value }))} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.phone')} *</label>
              <input type="tel" required placeholder="+420 123 456 789" value={newReservation.phone} onChange={e => setNewReservation(p => ({ ...p, phone: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.guests')} *</label>
              <select required value={newReservation.guests} onChange={e => setNewReservation(p => ({ ...p, guests: e.target.value }))} className={inputClass}>
                <option value="">{t('booking.guestsPlaceholder')}</option>
                {GUEST_OPTIONS.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('admin.newReservation.dateFrom')} *</label>
              {/* Arrival no earlier than today; departure at least the day after arrival. */}
              <input type="date" required min={localDateStr()} value={newReservation.dateFrom} onChange={e => setNewReservation(p => ({ ...p, dateFrom: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('admin.newReservation.dateTo')} *</label>
              <input type="date" required min={newReservation.dateFrom ? nextDayStr(newReservation.dateFrom) : nextDayStr(localDateStr())} value={newReservation.dateTo} onChange={e => setNewReservation(p => ({ ...p, dateTo: e.target.value }))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-stone-900">{t('admin.emailLang')} *</label>
            <select value={newReservation.lang} onChange={e => setNewReservation(p => ({ ...p, lang: e.target.value }))} className={inputClass}>
              <option value="cs">{t('admin.emailLang.cs')}</option>
              <option value="en">{t('admin.emailLang.en')}</option>
            </select>
          </div>
          <button
            type="submit"
            disabled={isCreating}
            className="btn btn-primary w-full"
          >
            {isCreating && <Loader2 className="animate-spin h-4 w-4" />}
            {isCreating ? t('admin.newReservation.creating') : t('admin.newReservation.submit')}
          </button>
        </form>
        </AdminDialog>
      )}

      {editReservation && (
        <AdminDialog title={t('admin.editReservation.title')} note={t('admin.editReservation.note')} closeLabel={t('admin.newReservation.cancel')} onClose={() => setEditReservation(null)}>
          <form onSubmit={handleEditReservation} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.firstName')} *</label>
              <input type="text" required value={editReservation.firstName} onChange={e => setEditReservation(p => p && ({ ...p, firstName: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.lastName')} *</label>
              <input type="text" required value={editReservation.lastName} onChange={e => setEditReservation(p => p && ({ ...p, lastName: e.target.value }))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.email')} *</label>
            <input type="email" required value={editReservation.email} onChange={e => setEditReservation(p => p && ({ ...p, email: e.target.value }))} className={inputClass} />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.phone')} *</label>
              <input type="tel" required placeholder="+420 123 456 789" value={editReservation.phone} onChange={e => setEditReservation(p => p && ({ ...p, phone: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('booking.guests')} *</label>
              <select required value={editReservation.guests} onChange={e => setEditReservation(p => p && ({ ...p, guests: e.target.value }))} className={inputClass}>
                <option value="">{t('booking.guestsPlaceholder')}</option>
                {GUEST_OPTIONS.map(n => <option key={n} value={n}>{n}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('admin.newReservation.dateFrom')} *</label>
              <input type="date" required min={localDateStr()} value={editReservation.dateFrom} onChange={e => setEditReservation(p => p && ({ ...p, dateFrom: e.target.value }))} className={inputClass} />
            </div>
            <div>
              <label className="mb-1.5 block font-semibold text-stone-900">{t('admin.newReservation.dateTo')} *</label>
              <input type="date" required min={editReservation.dateFrom ? nextDayStr(editReservation.dateFrom) : nextDayStr(localDateStr())} value={editReservation.dateTo} onChange={e => setEditReservation(p => p && ({ ...p, dateTo: e.target.value }))} className={inputClass} />
            </div>
          </div>
          <div>
            <label className="mb-1.5 block font-semibold text-stone-900">{t('admin.emailLang')} *</label>
            <select value={editReservation.lang} onChange={e => setEditReservation(p => p && ({ ...p, lang: e.target.value }))} className={inputClass}>
              <option value="">{t('admin.emailLang.both')}</option>
              <option value="cs">{t('admin.emailLang.cs')}</option>
              <option value="en">{t('admin.emailLang.en')}</option>
            </select>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-stone-900 cursor-pointer">
            <input type="checkbox" checked={notifyGuest} onChange={e => setNotifyGuest(e.target.checked)} className="h-5 w-5 accent-brand" />
            {t('admin.editReservation.notify')}
          </label>
          <button
            type="submit"
            disabled={isEditing}
            className="btn btn-primary w-full"
          >
            {isEditing && <Loader2 className="animate-spin h-4 w-4" />}
            {isEditing ? t('admin.editReservation.saving') : t('admin.editReservation.submit')}
          </button>
        </form>
        </AdminDialog>
      )}

      {statusChange && confirmTexts && (
        <AdminDialog title={confirmTexts[0]} note={confirmTexts[1]} closeLabel={t('admin.newReservation.cancel')} onClose={() => setStatusChange(null)}>
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={confirmStatusChange} className="btn btn-primary">{t('admin.confirm.yes')}</button>
            <button type="button" onClick={() => setStatusChange(null)} className="btn btn-outline">{t('admin.confirm.no')}</button>
          </div>
        </AdminDialog>
      )}

      {view === 'overview' && (
        <div className="mb-5 space-y-5">
          <div className="grid gap-5 lg:grid-cols-[5fr_8fr]">
            <section className="on-surface rounded-xl bg-surface p-5 text-on-surface sm:p-6">
              {next ? (
                <>
                  <h2 className="font-semibold">{day(next.date_from) < today ? t('admin.overview.currentStay') : t('admin.overview.nextArrival')}</h2>
                  <p className="mt-3 text-2xl font-bold leading-tight sm:text-3xl">
                    {longDate(next.date_from)} {t('admin.overview.from').replace('{time}', checkTimes.checkin)}
                  </p>
                  <p className="mt-4 text-surface-text">
                    {nameOf(next)}{next.guests != null && `, ${plural('person', next.guests)}`}, {plural('night', nightsOf(next))}
                  </p>
                  <p className="text-surface-text">
                    {t('admin.overview.departure').replace('{date}', longDate(next.date_to)).replace('{time}', checkTimes.checkout)}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    <a href={telOf(next)} className="btn btn-surface">{t('admin.overview.call').replace('{phone}', next.phone)}</a>
                    <StatusBadge status={next.status}>{next.status === 'paid' ? t('status.paid') : t('admin.filter.unpaid')}</StatusBadge>
                  </div>
                </>
              ) : (
                <>
                  <h2 className="font-semibold">{t('admin.overview.nextArrival')}</h2>
                  <p className="mt-3 text-xl">{t('admin.overview.noArrival')}</p>
                </>
              )}
            </section>

            <section className="panel p-5 sm:p-6">
              <h2 className="font-semibold text-stone-900">{t('admin.overview.waiting')}</h2>
              {lists.unpaid.length === 0 && unmatchedPayments.length === 0 ? (
                <p className="mt-3 text-stone-500">{t('admin.overview.nothingWaiting')}</p>
              ) : (
                <ul className="mt-3 divide-y divide-stone-200 border-t border-stone-200">
                  {lists.unpaid.slice(0, 2).map(res => (
                    <li key={res.id} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="font-semibold text-stone-900">{t('admin.overview.unpaid').replace('{name}', nameOf(res)).replace('{price}', money(res.price))}</p>
                        <p className="mt-0.5 whitespace-pre-line text-stone-500">{paymentTooltip(res)}</p>
                      </div>
                      <button type="button" onClick={() => setStatusChange({ reservation: res, status: 'paid' })} className="btn btn-outline">{t('admin.overview.markPaid')}</button>
                    </li>
                  ))}
                  {unmatchedPayments.map(payment => (
                    <li key={`payment-${payment.id}`} className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
                      <div className="min-w-0 flex-1 basis-64">
                        <p className="font-semibold text-stone-900">{t('admin.overview.unmatched').replace('{price}', money(payment.amount))}</p>
                        <p className="mt-0.5 text-stone-500">{t('admin.overview.unmatchedText').replace('{date}', shortDate(payment.date))}</p>
                      </div>
                      <Link href={`/${lang}/admin/payments`} className="btn btn-outline">{t('admin.overview.showPayment')}</Link>
                    </li>
                  ))}
                  {lists.unpaid.length > 2 && (
                    <li className="pt-4 text-stone-500">{t('admin.overview.moreUnpaid').replace('{count}', String(lists.unpaid.length - 2))}</li>
                  )}
                </ul>
              )}
            </section>
          </div>
          <SeasonGrid lang={lang} reservations={reservations} season={season} today={today} />
        </div>
      )}

      <section className="panel" aria-label={t('admin.tabs.reservations')}>
        <div className="flex items-center gap-2.5 overflow-x-auto p-4">
          {FILTERS[view].map(key => (
            <button key={key} type="button" aria-pressed={filter === key} onClick={() => setFilter(key)} className={`btn shrink-0 px-4 ${filter === key ? 'btn-primary' : 'btn-outline'}`}>
              {t(`admin.filter.${key}`)} ({lists[key].length})
            </button>
          ))}
        </div>
        {view === 'list' && (
          <div className="grid grid-cols-2 items-end gap-3 border-t border-stone-200 p-4 sm:flex sm:flex-wrap">
            <label className="col-span-2 font-semibold text-stone-900">
              <span className="mb-1.5 block">{t('admin.period.label')}</span>
              <select
                className="field font-normal sm:w-52"
                value={periodYear ?? (hasPeriod ? 'custom' : 'all')}
                onChange={e => setPeriod(e.target.value === 'all' ? ALL_TIME : yearPeriod(e.target.value))}
              >
                <option value="all">{t('admin.period.all')}</option>
                {years.map(y => <option key={y} value={y}>{y}</option>)}
                {hasPeriod && !periodYear && <option value="custom">{t('admin.period.custom')}</option>}
              </select>
            </label>
            <label className="min-w-0 font-semibold text-stone-900">
              <span className="mb-1.5 block">{t('admin.period.from')}</span>
              <input type="date" max={period.to || undefined} value={period.from} onChange={e => setPeriod(p => ({ ...p, from: e.target.value }))} className="field font-normal sm:w-44" />
            </label>
            <label className="min-w-0 font-semibold text-stone-900">
              <span className="mb-1.5 block">{t('admin.period.to')}</span>
              <input type="date" min={period.from || undefined} value={period.to} onChange={e => setPeriod(p => ({ ...p, to: e.target.value }))} className="field font-normal sm:w-44" />
            </label>
            {(hasPeriod || filter !== 'all') && (
              <button type="button" onClick={() => { setFilter('all'); setPeriod(ALL_TIME); }} className="btn btn-outline col-span-2">
                {t('admin.period.reset')}
              </button>
            )}
          </div>
        )}
        {view === 'list' && hiddenUpcoming > 0 && (filter === 'all' || filter === 'upcoming' || filter === 'unpaid') && (
          <div role="status" className="flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-tint px-4 py-3 text-stone-900">
            <p>{t('admin.period.hidden').replace('{count}', String(hiddenUpcoming))}</p>
            <button type="button" onClick={() => { setFilter('upcoming'); setPeriod(ALL_TIME); }} className="btn btn-outline">{t('admin.period.showHidden')}</button>
          </div>
        )}
        {rows.length === 0 ? (
          <p className="border-t border-stone-200 px-4 py-10 text-center text-stone-500">{t('admin.list.empty')}</p>
        ) : (
          <ul className="divide-y divide-stone-200 border-t border-stone-200">
            {rows.map((res: any) => {
              // The thank-you goes out no earlier than 24h after the stay ends
              // and at most once, ever — the filled heart is just an indicator.
              const alreadySent = !!res.thank_you_sent;
              const thankYouAllowed = !alreadySent && canSendThankYou(res.date_to);
              const payBy = res.exempt_from_auto_cancel ? day(res.date_from) : getPaymentDeadline(day(res.date_from), paymentDueDays);
              return (
                <li key={res.id} className="grid grid-cols-[1fr_auto] gap-x-4 gap-y-3 px-4 py-4 xl:grid-cols-[12rem_minmax(0,1fr)_6.5rem_12.5rem_15.5rem] xl:items-center">
                  <div>
                    <p className="font-bold text-stone-900">{termOf(res)}</p>
                    <p className="text-stone-500">{weekday(res.date_from)} – {weekday(res.date_to)}, {plural('night', nightsOf(res))}</p>
                  </div>
                  <div className="col-span-2 row-start-2 min-w-0 xl:col-span-1 xl:row-start-auto">
                    <p className="text-stone-900">
                      {nameOf(res)}
                      {/* Reservations from before the guest-count field exists have none. */}
                      {res.guests != null && <span className="text-stone-500">, {plural('person', res.guests)}</span>}
                    </p>
                    <p className="flex flex-wrap gap-x-3 text-sm text-stone-500">
                      <a href={telOf(res)} className="py-1 underline underline-offset-4 hover:text-brand">{res.phone}</a>
                      <a href={`mailto:${res.email}`} className="break-all py-1 underline underline-offset-4 hover:text-brand">{res.email}</a>
                    </p>
                    <p className="text-sm text-stone-500">
                      {t('admin.list.created').replace('{date}', new Date(res.created_at).toLocaleDateString(locale))}
                      {res.source && res.source !== 'web' && `, ${t(`admin.source.${res.source}` as any)}`}
                    </p>
                  </div>
                  <div className="col-start-2 row-start-1 text-right xl:col-start-auto xl:row-start-auto">
                    <p className="whitespace-nowrap font-bold text-stone-900">{money(res.price)}</p>
                    <p className="text-sm text-stone-500">VS {res.variable_symbol}</p>
                  </div>
                  <div className="col-span-2 xl:col-span-1 xl:pl-6">
                    <StatusBadge status={res.status} title={res.status === 'reserved' ? paymentTooltip(res) : undefined}>
                      {res.status === 'reserved' ? t('admin.list.payBy').replace('{date}', shortDate(payBy)) : t(`status.${res.status}` as any)}
                    </StatusBadge>
                  </div>
                  <div className="col-span-2 flex flex-wrap items-center gap-2 xl:col-span-1 xl:justify-end">
                    {res.status === 'reserved' && (
                      <button type="button" onClick={() => openEdit(res)} className="btn btn-outline px-4">{t('admin.list.edit')}</button>
                    )}
                    {res.status === 'paid' && (
                      <button
                        type="button"
                        onClick={() => handleSendThankYou(res.id)}
                        disabled={isSending === res.id || !thankYouAllowed}
                        aria-label={alreadySent ? t('admin.thankYouAlreadySent') : t('admin.sendThankYou')}
                        title={alreadySent ? t('admin.thankYouAlreadySent') : (!thankYouAllowed ? t('admin.thankYouTooEarly') : t('admin.sendThankYou'))}
                        className="flex h-11 w-11 items-center justify-center rounded-md border border-stone-300 text-brand hover:bg-tint disabled:cursor-not-allowed disabled:border-stone-200 disabled:text-stone-400"
                      >
                        <Heart aria-hidden="true" className={`h-5 w-5 ${alreadySent ? 'fill-current' : ''}`} />
                      </button>
                    )}
                    <select
                      aria-label={`${t('admin.list.changeStatus')}: ${nameOf(res)}, ${termOf(res)}`}
                      className="status-select field w-auto"
                      value={res.status}
                      onChange={(e) => setStatusChange({ reservation: res, status: e.target.value })}
                    >
                      <option value="reserved">{t('status.reserved')}</option>
                      <option value="paid">{t('status.paid')}</option>
                      <option value="cancelled">{t('status.cancelled')}</option>
                    </select>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
        {view === 'overview' && (
          <div className="border-t border-stone-200 p-4">
            <Link href={`/${lang}/admin/reservations`} className="inline-flex min-h-11 items-center font-semibold text-brand underline underline-offset-4">{t('admin.overview.allReservations')}</Link>
          </div>
        )}
      </section>
    </div>
  );
}
