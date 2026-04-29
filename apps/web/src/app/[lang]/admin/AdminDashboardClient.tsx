'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useTranslations } from '@/i18n/utils';
import { Heart } from 'lucide-react';

export default function AdminDashboardClient({ initialReservations, lang }: { initialReservations: any[], lang: string }) {
  const t = useTranslations(lang as any);
  const [reservations, setReservations] = useState(initialReservations);
  const [isSending, setIsSending] = useState<number | null>(null);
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
        alert(data.error || t('admin.settings.saveError'));
      }
    } catch (err) {
      setReservations(previousReservations); // Rollback
      alert('Chyba spojení.');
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
        alert(lang === 'cs' ? 'Děkovný e-mail byl odeslán.' : 'Thank you email has been sent.');
        router.refresh();
      } else {
        alert(lang === 'cs' ? 'Chyba při odesílání.' : 'Error while sending.');
      }
    } catch (err) {
      alert('Chyba spojení.');
    } finally {
      setIsSending(null);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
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
                  {new Date(res.created_at).toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US')}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-semibold text-stone-900">{res.first_name} {res.last_name}</div>
                  <div className="text-xs text-stone-500">{res.email}</div>
                  <div className="text-xs text-stone-500">{res.phone}</div>
                </td>
                <td className="px-6 py-4 text-sm text-stone-700 font-medium">
                  {new Date(res.date_from).toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-US')} - {new Date(res.date_to).toLocaleDateString(lang === 'cs' ? 'cs-CZ' : 'en-US')}
                </td>
                <td className="px-6 py-4">
                  <div className="text-sm font-bold text-stone-900">{res.price?.toLocaleString(lang === 'cs' ? 'cs-CZ' : 'en-US')} {lang === 'cs' ? 'Kč' : 'CZK'}</div>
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

                    {res.status === 'paid' && (
                      <button
                        onClick={() => handleSendThankYou(res.id)}
                        disabled={isSending === res.id}
                        title={res.thank_you_sent ? (lang === 'cs' ? 'Znovu odeslat poděkování' : 'Resend thank you') : (lang === 'cs' ? 'Odeslat poděkování' : 'Send thank you')}
                        className={`p-1.5 rounded transition-colors ${
                          res.thank_you_sent 
                            ? 'bg-purple-100 text-purple-600 hover:bg-purple-200' 
                            : 'bg-stone-100 text-stone-400 hover:bg-purple-50 hover:text-purple-600'
                        } ${isSending === res.id ? 'animate-pulse opacity-50' : ''}`}
                      >
                        <Heart className={`h-4 w-4 ${res.thank_you_sent ? 'fill-current' : ''}`} />
                      </button>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
