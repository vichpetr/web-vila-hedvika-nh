'use client';

import React, { useState, useEffect } from 'react';
import { useTranslations } from '@/i18n/utils';
import { Mail, Landmark, Settings, Search, Clock, Calendar as CalendarIcon, Info } from 'lucide-react';

export default function AuditClient({ initialLogs, lang }: { initialPayments?: any, initialLogs: any[], lang: string }) {
  const t = useTranslations(lang as any);
  const [logs, setLogs] = useState(initialLogs);
  const [filterType, setFilterType] = useState('all');
  const [filterDate, setFilterDate] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const fetchLogs = async () => {
    setIsLoading(true);
    try {
      const params = new URLSearchParams();
      if (filterType !== 'all') params.append('type', filterType);
      if (filterDate) params.append('date', filterDate);
      
      const res = await fetch(`/api/admin/audit?${params.toString()}`);
      if (res.ok) {
        const data = await res.json() as any[];
        setLogs(data);
      }
    } catch (e) {
      console.error('Fetch logs failed:', e);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isMounted) fetchLogs();
  }, [filterType, filterDate]);

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'email': return <Mail className="h-4 w-4 text-blue-500" />;
      case 'fio_api': return <Landmark className="h-4 w-4 text-green-500" />;
      case 'system': return <Settings className="h-4 w-4 text-stone-500" />;
      default: return <Info className="h-4 w-4 text-stone-400" />;
    }
  };

  const getTypeLabel = (type: string) => {
    return t(`admin.audit.type.${type}` as any) || type;
  };

  const formatDateTime = (dateStr: string) => {
    if (!isMounted) return '';
    try {
      return new Date(dateStr).toLocaleString('cs-CZ', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit'
      });
    } catch (e) {
      return dateStr;
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">{t('admin.audit.title')}</h1>
          <p className="text-stone-500 text-sm">{t('admin.audit.description')}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <CalendarIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 pointer-events-none" />
            <input 
              type="date" 
              value={filterDate}
              onChange={(e) => setFilterDate(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white border border-stone-200 rounded-lg text-sm outline-none focus:ring-2 focus:ring-stone-500"
            />
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-stone-400 pointer-events-none" />
            <select 
              value={filterType}
              onChange={(e) => setFilterType(e.target.value)}
              className="pl-10 pr-8 py-2 bg-white border border-stone-200 rounded-lg text-sm outline-none appearance-none focus:ring-2 focus:ring-stone-500 min-w-[160px]"
            >
              <option value="all">{t('admin.audit.allTypes')}</option>
              <option value="email">{t('admin.audit.type.email')}</option>
              <option value="fio_api">{t('admin.audit.type.fio_api')}</option>
              <option value="system">{t('admin.audit.type.system')}</option>
            </select>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-stone-200 overflow-hidden">
        <div className="overflow-x-auto no-scrollbar">
          <table className="min-w-[800px] md:w-full divide-y divide-stone-200">
            <thead className="bg-stone-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider w-48">{t('admin.createdAt')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider w-32">{t('admin.audit.type')}</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-stone-500 uppercase tracking-wider">{t('admin.audit.message')}</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-stone-200">
              {logs.length === 0 ? (
                <tr>
                  <td colSpan={3} className="px-6 py-12 text-center text-stone-400 italic">
                    {isLoading ? 'Načítám...' : 'Žádné záznamy nebyly nalezeny.'}
                  </td>
                </tr>
              ) : (
                logs.map((log) => (
                  <tr key={log.id} className="hover:bg-stone-50 transition-colors">
                    <td className="px-6 py-4 whitespace-nowrap text-xs text-stone-500 font-mono">
                      <div className="flex items-center gap-2">
                        <Clock className="h-3 w-3" />
                        {formatDateTime(log.created_at)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm font-medium text-stone-700">
                        {getTypeIcon(log.type)}
                        {getTypeLabel(log.type)}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-sm text-stone-600 leading-relaxed">
                      {log.message}
                      {log.details && (
                        <div className="mt-1 text-[10px] text-stone-400 font-mono break-all opacity-0 group-hover:opacity-100 transition-opacity">
                          {log.details}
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
