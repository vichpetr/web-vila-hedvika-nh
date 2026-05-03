'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from '@/i18n/utils';
import { RefreshCw, CheckCircle2, XCircle, Check, AlertCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function PaymentsClient({ initialPayments, lang }: { initialPayments: any[], lang: string }) {
  const t = useTranslations(lang as any);
  const [payments, setPayments] = useState(initialPayments);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isMounted, setIsMounted] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const showToast = (message: string, type: 'success' | 'error') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 5000);
  };

  const formatDate = (dateStr: string) => {
    if (!isMounted) return ''; 
    try {
      // Basic cleanup of Fio's date format if it has +0200
      const dateOnly = dateStr.split('+')[0];
      return new Date(dateOnly).toLocaleDateString('cs-CZ');
    } catch (e) {
      return dateStr;
    }
  };

  const handleSync = async () => {
    setIsSyncing(true);
    try {
      const response = await fetch('/api/admin/sync-payments', { method: 'POST' });
      const data = await response.json() as any;

      if (response.ok) {
        const res = await fetch('/api/admin/payments');
        if (res.ok) {
          const freshPayments = await res.json() as any;
          setPayments(freshPayments);
        }
        showToast(`Synchronizace proběhla úspěšně. Zpracováno: ${data.processedCount}, Spárováno: ${data.pairedCount}`, 'success');
      } else {
        showToast(`Chyba synchronizace: ${data.message || 'Server error'}`, 'error');
      }
    } catch (err) {
      showToast('Chyba spojení se serverem.', 'error');
    } finally {
      setIsSyncing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div 
            initial={{ opacity: 0, y: -20, x: '-50%' }}
            animate={{ opacity: 1, y: 0, x: '-50%' }}
            exit={{ opacity: 0, y: -20, x: '-50%' }}
            className={`fixed top-8 left-1/2 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border ${
              toast.type === 'success' 
                ? 'bg-white border-green-100 text-green-800' 
                : 'bg-white border-red-100 text-red-800'
            }`}
          >
            {toast.type === 'success' ? (
              <div className="bg-green-100 p-1.5 rounded-full">
                <Check className="h-5 w-5 text-green-600" />
              </div>
            ) : (
              <div className="bg-red-100 p-1.5 rounded-full">
                <AlertCircle className="h-5 w-5 text-red-600" />
              </div>
            )}
            <span className="font-medium text-sm">{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-4 text-stone-400 hover:text-stone-600">
              <XCircle className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t('admin.payments.title')}</h1>
          <p className="text-stone-500 text-sm">{t('admin.payments.description')}</p>
        </div>
        <button 
          onClick={handleSync}
          disabled={isSyncing}
          className="flex items-center gap-2 bg-stone-800 text-white px-4 py-2 rounded-lg hover:bg-stone-700 transition-colors disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {t('admin.payments.syncBtn')}
        </button>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto no-scrollbar">
          <table className="min-w-[800px] md:w-full divide-y divide-stone-200">
            <thead className="bg-stone-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">{t('admin.createdAt')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">{t('admin.payments.sender')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">{t('admin.variableSymbol')}</th>
                <th className="px-6 py-3 text-right text-xs font-medium text-stone-500 uppercase tracking-wider">{t('admin.price')}</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-stone-500 uppercase tracking-wider">{t('admin.payments.mapped')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-stone-200">
              {payments.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-stone-400 italic">
                    {t('admin.payments.noPayments')}
                  </td>
                </tr>
              ) : (
                payments.map((p) => (
                  <tr key={p.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-500">
                      {formatDate(p.date)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-stone-900">{p.sender_name || 'Neznámý'}</div>
                      <div className="text-xs text-stone-400">{p.sender_account}/{p.sender_bank}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-stone-600">
                      {p.variable_symbol}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-right font-bold text-stone-900">
                      {p.amount.toLocaleString('cs-CZ')} {p.currency || 'Kč'}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {p.reservation_id ? (
                        <div className="flex flex-col items-center gap-1 group">
                          <CheckCircle2 className="h-5 w-5 text-green-500" />
                          <span className="text-[10px] text-green-600 font-medium">
                            {p.first_name} {p.last_name}
                          </span>
                        </div>
                      ) : (
                        <div className="flex justify-center">
                          <XCircle className="h-5 w-5 text-stone-300" />
                        </div>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
