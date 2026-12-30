'use client';

import React, { useState } from 'react';
import { Mail, ShieldCheck, XCircle, CheckCircle, Smartphone, Monitor, BellRing, Ban, Heart, Pencil } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';

export default function EmailPreviewClient({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [selectedType, setSelectedType] = useState('booking');
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');

  const [emailLang, setEmailLang] = useState('cs');

  const emailTypes = [
    { id: 'booking', icon: Mail },
    { id: 'booking-updated', icon: Pencil },
    { id: 'payment-reminder', icon: BellRing },
    { id: 'paid', icon: CheckCircle },
    { id: 'cancel', icon: XCircle },
    { id: 'auto-cancel', icon: Ban },
    { id: 'thank-you', icon: Heart },
    { id: 'booking:admin', icon: ShieldCheck },
    { id: 'paid:admin', icon: ShieldCheck },
    { id: 'cancel:admin', icon: ShieldCheck },
    { id: 'auto-cancel:admin', icon: ShieldCheck },
  ].map(type => {
    const [kind, audience] = type.id.split(':');
    return { ...type, label: t(`admin.sentEmails.kind.${kind}` as any) + (audience ? ` – ${t('admin.sentEmails.forAdmin').toLowerCase()}` : '') };
  });
  const isAdminEmail = selectedType.endsWith(':admin');

  return (
    <div className="">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className="w-full lg:w-72 flex-shrink-0">
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="p-4 bg-stone-50 border-b border-stone-200">
              <h3 className="font-bold text-stone-900 flex items-center gap-2">
                <Mail className="h-4 w-4" />
                {t('admin.emails.types')}
              </h3>
            </div>
            <div className="p-2">
              {emailTypes.map((type) => {
                const Icon = type.icon;
                const isSelected = selectedType === type.id;
                return (
                  <button
                    key={type.id}
                    onClick={() => setSelectedType(type.id)}
                    className={`w-full flex items-center gap-3 text-left px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      isSelected 
                        ? 'bg-brand text-white' 
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isSelected ? 'text-white' : 'text-brand'}`} />
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          {!isAdminEmail && (
            <label className="mt-6 block font-semibold text-stone-900">
              {t('admin.emailLang')}
              <select value={emailLang} onChange={e => setEmailLang(e.target.value)} className="field mt-1.5 min-h-11 font-normal">
                <option value="cs">{t('admin.emailLang.cs')}</option>
                <option value="en">{t('admin.emailLang.en')}</option>
                <option value="">{t('admin.emailLang.both')}</option>
              </select>
            </label>
          )}

          <div className="mt-6 bg-stone-100 p-4 rounded-xl border border-stone-200">
            <h4 className="text-sm font-bold text-stone-500 mb-2">{t('admin.emails.previewDevice')}</h4>
            <div className="flex gap-2">
              <button 
                onClick={() => setViewMode('desktop')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${
                  viewMode === 'desktop' ? 'bg-white text-stone-900 shadow-sm border border-stone-200' : 'text-stone-500 hover:bg-stone-200'
                }`}
              >
                <Monitor className="h-3 w-3" />
                {t('admin.emails.desktop')}
              </button>
              <button 
                onClick={() => setViewMode('mobile')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-sm font-bold transition-all ${
                  viewMode === 'mobile' ? 'bg-white text-stone-900 shadow-sm border border-stone-200' : 'text-stone-500 hover:bg-stone-200'
                }`}
              >
                <Smartphone className="h-3 w-3" />
                {t('admin.emails.mobile')}
              </button>
            </div>
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-grow">
          <div className="bg-stone-200 rounded-xl p-2 sm:p-6 flex justify-center items-center h-[70dvh] min-h-[560px] border border-stone-300">
            <div 
              className={`bg-white shadow-2xl transition-all duration-300 overflow-hidden ${
                viewMode === 'desktop' ? 'w-full h-full rounded-xl' : 'w-[375px] h-[667px] rounded-[3rem] border-[12px] border-stone-900 shadow-stone-400'
              }`}
            >
              <iframe 
                src={`/api/admin/email-preview?type=${selectedType}&lang=${emailLang}`}
                className="w-full h-full border-none"
                title="Email Preview"
              />
            </div>
          </div>
          <p className="mt-4 text-center text-sm text-stone-500">
            {t('admin.emails.note')}
          </p>
        </div>
      </div>
    </div>
  );
}
