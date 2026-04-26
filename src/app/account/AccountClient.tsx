'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Calendar, Trash2, X } from 'lucide-react';

export default function AccountClient({ 
  initialReservations, 
  cancellationFeeDays 
}: { 
  initialReservations: any[], 
  cancellationFeeDays: number 
}) {
  const router = useRouter();
  const [activeReservationId, setActiveReservationId] = useState<string | null>(null);
  const [modalType, setModalType] = useState<'free' | 'fee' | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);

  const statuses: Record<string, string> = {
    reserved: 'Rezervováno',
    paid: 'Zaplaceno',
    cancelled: 'Zrušeno'
  };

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
        alert(data.error || 'Chyba při rušení rezervace.');
      }
    } catch (err) {
      alert('Chyba spojení.');
    } finally {
      setIsProcessing(false);
    }
  };

  return (
    <>
      {initialReservations.length === 0 ? (
        <div className="bg-white p-12 rounded-2xl border border-stone-200 text-center shadow-sm">
          <Calendar className="h-12 w-12 text-stone-300 mx-auto mb-4" />
          <p className="text-stone-500">Zatím nemáte žádné rezervace.</p>
          <a href="/cs#booking" className="mt-4 inline-block text-stone-800 font-bold hover:underline">Vytvořit novou rezervaci</a>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6">
          {initialReservations.map((res: any) => {
            const startDate = new Date(res.date_from);
            const daysUntilArrival = Math.ceil((startDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
            const canCancelFree = daysUntilArrival >= cancellationFeeDays;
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
                        {new Date(res.date_from).toLocaleDateString('cs-CZ')} - {new Date(res.date_to).toLocaleDateString('cs-CZ')}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                        res.status === 'paid' ? 'bg-green-100 text-green-700' : 
                        res.status === 'cancelled' ? 'bg-red-100 text-red-700' : 
                        'bg-amber-100 text-amber-700'
                      }`}>
                        {statuses[res.status] || res.status}
                      </span>
                    </div>
                    <div className="text-sm text-stone-500 flex flex-wrap gap-x-4 gap-y-1">
                      <span>Cena: <strong>{res.price?.toLocaleString('cs-CZ')} Kč</strong></span>
                      <span>VS: <strong>{res.variable_symbol}</strong></span>
                    </div>
                  </div>

                  <div className="flex flex-col items-end gap-2">
                    {!isCancelled && !isPast && (
                      <button 
                        onClick={() => handleCancelRequest(res.id, canCancelFree)}
                        className="bg-white border border-red-200 text-red-600 px-6 py-2 rounded-xl text-sm font-bold hover:bg-red-50 transition-all shadow-sm flex items-center gap-2"
                      >
                        <Trash2 className="h-4 w-4" />
                        Zrušit rezervaci
                      </button>
                    )}
                    {!isCancelled && !isPast && (
                      <span className={`text-[10px] font-medium ${canCancelFree ? 'text-green-600' : 'text-amber-600'}`}>
                        {canCancelFree 
                          ? `Bezplatné storno možné do ${new Date(startDate.getTime() - cancellationFeeDays * 24 * 60 * 60 * 1000).toLocaleDateString('cs-CZ')}`
                          : 'Storno bude účtováno se storno poplatkem'}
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
            <h3 className="text-2xl font-bold text-stone-900 mb-4">Opravdu si přejete zrušit rezervaci?</h3>
            <p className="text-stone-600 mb-8 text-sm leading-relaxed">
              {modalType === 'free' 
                ? 'Vaše rezervace bude zrušena bez storno poplatku.'
                : 'Pozor: Platnost bezplatného storna již vypršela. Zrušení rezervace může být spojeno s poplatkem dle ubytovacího řádu.'}
            </p>
            
            <div className="flex flex-col gap-3">
              <button 
                onClick={confirmCancel}
                disabled={isProcessing}
                className="w-full bg-red-600 text-white py-3 rounded-xl font-bold hover:bg-red-700 transition-colors shadow-lg disabled:opacity-50"
              >
                {isProcessing ? 'Ruším...' : 'Ano, zrušit rezervaci'}
              </button>
              <button 
                onClick={() => setModalType(null)}
                className="w-full bg-stone-100 text-stone-700 py-3 rounded-xl font-bold hover:bg-stone-200 transition-colors"
              >
                Zpět
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
