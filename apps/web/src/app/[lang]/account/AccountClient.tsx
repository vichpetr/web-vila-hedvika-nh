'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Trash2 } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';

export default function AccountClient({ 
  initialReservations, 
  user,
  lang,
  settingsMap,
  hideHeader = false
}: { 
  initialReservations: any[], 
  user: any,
  lang: string,
  settingsMap: Record<string, string>,
  hideHeader?: boolean
}) {
  const t = getTranslations(lang as any);
  const router = useRouter();
  const [activeReservationId, setActiveReservationId] = useState<string | null>(null);
  const [modalType, setModalType] = useState<'free' | 'fee' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  // Free-cancellation cutoff = the payment deadline (single "point of no return"):
  // before it the guest can still cancel freely, after it unpaid reservations are
  // auto-cancelled anyway. Same setting drives the payment lifecycle.
  const freeCancelDays = parseInt(settingsMap['payment_due_days_before_arrival'] || '10');

  const now = new Date();

  const handleCancelRequest = (id: string, isFree: boolean) => {
    setActiveReservationId(id);
    setModalType(isFree ? 'free' : 'fee');
  };

  const confirmCancel = async () => {
    if (!activeReservationId) return;
    setIsProcessing(true);

    try {
      const response = await fetch('/api/booking/cancel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: activeReservationId })
      });

      if (response.ok) {
        setModalType(null);
        router.refresh();
      } else {
        const data = await response.json() as { error?: string };
        toast(data.error || t('booking.error'), 'error');
      }
    } catch (err) {
      toast('Chyba spojení.', 'error');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      {!hideHeader && (
        <div className="mb-12">
          <h1 className="text-3xl font-bold text-stone-900 mb-2">{t('account.title')}</h1>
          <p className="text-stone-500">{t('admin.loggedInAs')}: <strong>{user.email}</strong></p>
        </div>
      )}

      {initialReservations.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-stone-200 text-center shadow-sm">
          <Calendar className="h-12 w-12 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-500">{t('account.noReservations')}</p>
          <a href={`/${lang}#booking`} className="mt-4 inline-block text-stone-800 font-bold hover:underline">{t('account.createNew')}</a>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {initialReservations.map((res: any) => {
            const startDate = new Date(res.date_from);
            const daysUntilArrival = Math.ceil((startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            const canCancelFree = daysUntilArrival >= freeCancelDays;
            const isPast = startDate < now;
            const isCancelled = res.status === 'cancelled';

            return (
              <div key={res.id} className="bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col md:flex-row">
                <div className={`w-2 md:w-4 shrink-0 ${
                  res.status === 'paid' ? 'bg-green-500' : 
                  res.status === 'cancelled' ? 'bg-red-500' : 
                  'bg-amber-500'
                }`}></div>
                
                <div className="p-6 grow flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div>
                    <div className="flex items-center gap-3 mb-2">
                      <span className="text-lg font-bold text-stone-900">
                        {new Date(res.date_from).toLocaleDateString(t('common.locale'))} - {new Date(res.date_to).toLocaleDateString(t('common.locale'))}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        res.status === 'paid' ? 'bg-green-100 text-green-700' : 
                        res.status === 'cancelled' ? 'bg-red-100 text-red-700' : 
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {t(`status.${res.status}` as any)}
                      </span>
                    </div>
                    <div className="text-sm text-stone-500 flex flex-wrap gap-x-4 gap-y-1">
                      <span>{t('admin.price')}: <strong>{res.price?.toLocaleString(t('common.locale'))} {t('common.currency')}</strong></span>
                      <span>{t('admin.variableSymbol')}: <strong>{res.variable_symbol}</strong></span>
                      {/* Reservations from before the guest-count field exists have none. */}
                      {res.guests != null && (
                        <span>{t('booking.guests')}: <strong>{res.guests}</strong></span>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    {!isCancelled && !isPast && (
                      <button 
                        onClick={() => handleCancelRequest(res.id, canCancelFree)}
                        className="bg-white border border-red-200 text-red-600 px-6 py-2 rounded-xl text-sm font-bold hover:bg-red-50 transition-all shadow-sm flex items-center gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        {t('account.cancel')}
                      </button>
                    )}
                    {!isCancelled && !isPast && (
                      <span className={`text-[10px] font-medium ${canCancelFree ? 'text-green-600' : 'text-amber-600'}`}>
                        {canCancelFree 
                          ? `${t('account.freeCancelUntil')} ${new Date(startDate.getTime() - freeCancelDays * 24 * 60 * 60 * 1000).toLocaleDateString(t('common.locale'))}`
                          : t('account.feeWillApply')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Cancellation Modal */}
      {modalType && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-stone-900/60 backdrop-blur-sm" onClick={() => setModalType(null)}></div>
          <div className="bg-white rounded-3xl p-8 max-w-md w-full relative z-10 shadow-2xl animate-in fade-in zoom-in duration-300">
            <h3 className="text-2xl font-bold text-stone-900 mb-4">{t('account.cancelConfirmTitle')}</h3>
            <p className="text-stone-600 mb-8 text-sm leading-relaxed">
              {modalType === 'free' 
                ? t('account.cancelFree')
                : t('account.cancelWithFee')}
            </p>
            
            <div className="flex flex-col gap-3">
              <button 
                onClick={confirmCancel}
                disabled={isProcessing}
                className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg disabled:opacity-50"
              >
                {isProcessing ? t('account.processing') : t('account.confirmBtn')}
              </button>
              <button 
                onClick={() => setModalType(null)}
                className="w-full bg-stone-100 text-stone-700 py-3 rounded-xl font-bold hover:bg-stone-200 transition-colors"
              >
                {t('account.back')}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
