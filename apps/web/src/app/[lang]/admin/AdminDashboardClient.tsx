'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';
import { canSendThankYou } from '@vila-hedvika/shared';
import { Heart, Plus, Link2, Loader2, X } from 'lucide-react';

const EMPTY_NEW_RESERVATION = { firstName: '', lastName: '', email: '', phone: '', dateFrom: '', dateTo: '' };

/** YYYY-MM-DD in the admin's local timezone (en-CA formats exactly like that). */
const localDateStr = (d: Date = new Date()) => d.toLocaleDateString('en-CA');

const nextDayStr = (dateStr: string) => {
  const d = new Date(`${dateStr}T00:00:00`);
  d.setDate(d.getDate() + 1);
  return localDateStr(d);
};

export default function AdminDashboardClient({ initialReservations, lang }: { initialReservations: any[], lang: string }) {
  const t = getTranslations(lang as any);
  const [reservations, setReservations] = useState(initialReservations);
  const [isSending, setIsSending] = useState<number | null>(null);
  const [showNewModal, setShowNewModal] = useState(false);
  const [newReservation, setNewReservation] = useState(EMPTY_NEW_RESERVATION);
  const [isCreating, setIsCreating] = useState(false);
  const [linkMessage, setLinkMessage] = useState<string | null>(null);
  const router = useRouter();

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
      toast('Chyba spojení.', 'error');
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
      toast('Chyba spojení.', 'error');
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
      toast('Chyba spojení.', 'error');
    } finally {
      setIsCreating(false);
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

  const inputClass = "w-full px-3 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm";

  return (
    <div>
      <div className="flex flex-wrap items-center gap-3 mb-4">
        <button
          onClick={() => setShowNewModal(true)}
          className="flex items-center gap-2 bg-stone-800 text-white px-4 py-2 rounded-md text-sm font-semibold hover:bg-stone-700 transition-colors"
        >
          <Plus className="h-4 w-4" /> {t('admin.newReservation')}
        </button>
        <button
          onClick={handleCopyBookingLink}
          className="flex items-center gap-2 bg-white border border-stone-300 text-stone-700 px-4 py-2 rounded-md text-sm font-semibold hover:bg-stone-100 transition-colors"
        >
          <Link2 className="h-4 w-4" /> {t('admin.bookingLink')}
        </button>
        {linkMessage && <span className="text-xs text-stone-600 font-medium">{linkMessage}</span>}
      </div>

      {showNewModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-stone-900/40 backdrop-blur-sm" onClick={() => setShowNewModal(false)}></div>
          <div className="bg-white rounded-2xl p-6 sm:p-8 max-w-lg w-full relative z-10 shadow-2xl">
            <div className="flex justify-between items-start mb-2">
              <h3 className="text-xl font-bold text-stone-900">{t('admin.newReservation.title')}</h3>
              <button onClick={() => setShowNewModal(false)} aria-label={t('admin.newReservation.cancel')} className="p-1 rounded hover:bg-stone-100 text-stone-500">
                <X className="h-5 w-5" />
              </button>
            </div>
            <p className="text-xs text-stone-500 mb-6">{t('admin.newReservation.note')}</p>
            <form onSubmit={handleCreateReservation} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('booking.firstName')} *</label>
                  <input type="text" required value={newReservation.firstName} onChange={e => setNewReservation(p => ({ ...p, firstName: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('booking.lastName')} *</label>
                  <input type="text" required value={newReservation.lastName} onChange={e => setNewReservation(p => ({ ...p, lastName: e.target.value }))} className={inputClass} />
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">{t('booking.email')} *</label>
                <input type="email" required value={newReservation.email} onChange={e => setNewReservation(p => ({ ...p, email: e.target.value }))} className={inputClass} />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-1">{t('booking.phone')} *</label>
                <input type="tel" required placeholder="+420 123 456 789" value={newReservation.phone} onChange={e => setNewReservation(p => ({ ...p, phone: e.target.value }))} className={inputClass} />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('admin.newReservation.dateFrom')} *</label>
                  {/* Arrival no earlier than today; departure at least the day after arrival. */}
                  <input type="date" required min={localDateStr()} value={newReservation.dateFrom} onChange={e => setNewReservation(p => ({ ...p, dateFrom: e.target.value }))} className={inputClass} />
                </div>
                <div>
                  <label className="block text-sm font-medium text-stone-700 mb-1">{t('admin.newReservation.dateTo')} *</label>
                  <input type="date" required min={newReservation.dateFrom ? nextDayStr(newReservation.dateFrom) : nextDayStr(localDateStr())} value={newReservation.dateTo} onChange={e => setNewReservation(p => ({ ...p, dateTo: e.target.value }))} className={inputClass} />
                </div>
              </div>
              <button
                type="submit"
                disabled={isCreating}
                className="w-full bg-stone-800 text-white py-3 rounded-md font-semibold hover:bg-stone-700 transition-colors disabled:opacity-50 flex items-center justify-center gap-2"
              >
                {isCreating && <Loader2 className="animate-spin h-4 w-4" />}
                {isCreating ? t('admin.newReservation.creating') : t('admin.newReservation.submit')}
              </button>
            </form>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
      <div className="overflow-x-auto no-scrollbar">
        <table className="min-w-[800px] md:w-full text-left border-collapse">
          <thead>
            <tr className="bg-stone-50 border-b border-stone-200">
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">{t('admin.createdAt')}</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">{t('admin.guest')}</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">{t('admin.term')}</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">{t('admin.price')} & VS</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">{t('admin.status')}</th>
              <th className="px-6 py-4 text-xs font-bold text-stone-500 uppercase tracking-wider">{t('admin.action')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-stone-100">
            {reservations.map((res: any) => (
              <tr key={res.id} className="hover:bg-stone-50/50 transition-colors">
                <td className="px-6 py-4 text-sm text-stone-500">
                  {new Date(res.created_at).toLocaleString(t('common.locale'))}
                  {res.source && res.source !== 'web' && (
                    <div className="text-[10px] font-bold uppercase tracking-wider text-stone-400">{t(`admin.source.${res.source}` as any)}</div>
                  )}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-stone-900">{res.first_name} {res.last_name}</div>
                  <div className="text-xs text-stone-500">{res.email}</div>
                  <div className="text-xs text-stone-500">{res.phone}</div>
                </td>
                <td className="px-6 py-4 text-sm text-stone-700 font-medium">
                  {new Date(res.date_from).toLocaleDateString(t('common.locale'))} - {new Date(res.date_to).toLocaleDateString(t('common.locale'))}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-bold text-stone-900">{res.price?.toLocaleString(t('common.locale'))} {t('common.currency')}</div>
                  <div className="text-[10px] text-stone-500 uppercase tracking-tighter">VS: {res.variable_symbol}</div>
                </td>
                <td className="px-6 py-4">
                  <span className={`px-2 py-1 rounded-full text-[10px] font-bold uppercase ${
                    res.status === 'paid' ? 'bg-green-100 text-green-700' : 
                    res.status === 'cancelled' ? 'bg-red-100 text-red-700' : 
                    'bg-amber-100 text-amber-700'
                  }`}>
                    {t(`status.${res.status}` as any)}
                  </span>
                </td>
                <td className="px-6 py-4 text-sm">
                  <div className="flex items-center gap-2">
                    <select 
                      className="status-select bg-stone-50 border border-stone-200 rounded px-2 py-1 text-xs focus:ring-2 focus:ring-stone-500 outline-none"
                      value={res.status}
                      onChange={(e) => handleStatusChange(res.id, e.target.value)}
                    >
                      <option value="reserved">{t('status.reserved')}</option>
                      <option value="paid">{t('status.paid')}</option>
                      <option value="cancelled">{t('status.cancelled')}</option>
                    </select>

                    {res.status === 'paid' && (() => {
                      // The thank-you goes out no earlier than 24h after the stay ends
                      // and at most once, ever — the filled heart is just an indicator.
                      const alreadySent = !!res.thank_you_sent;
                      const thankYouAllowed = !alreadySent && canSendThankYou(res.date_to);
                      return (
                        <button
                          onClick={() => handleSendThankYou(res.id)}
                          disabled={isSending === res.id || !thankYouAllowed}
                          title={alreadySent ? t('admin.thankYouAlreadySent') : (!thankYouAllowed ? t('admin.thankYouTooEarly') : t('admin.sendThankYou'))}
                          className={`p-1.5 rounded transition-colors ${
                            alreadySent
                              ? 'bg-purple-100 text-purple-600 cursor-default'
                              : !thankYouAllowed
                                ? 'bg-stone-100 text-stone-300 cursor-not-allowed'
                                : 'bg-stone-100 text-stone-400 hover:bg-purple-50 hover:text-purple-600'
                          } ${isSending === res.id ? 'animate-pulse opacity-50' : ''}`}
                        >
                          <Heart className={`h-4 w-4 ${alreadySent ? 'fill-current' : ''}`} />
                        </button>
                      );
                    })()}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      </div>
    </div>
  );
}
