'use client';

import React, { useState } from 'react';
import { Mail, User, ShieldCheck, XCircle, CheckCircle, Smartphone, Monitor } from 'lucide-react';

export default function EmailPreviewClient() {
  const [selectedType, setSelectedType] = useState('client');
  const [viewMode, setViewMode] = useState<'desktop' | 'mobile'>('desktop');

  const emailTypes = [
    { id: 'client', label: 'Potvrzení rezervace (Klient)', icon: Mail, color: 'text-blue-600' },
    { id: 'thank-you', label: 'Poděkování (Klient)', icon: CheckCircle, color: 'text-purple-600' },
    { id: 'paid', label: 'Platba přijata (Klient)', icon: CheckCircle, color: 'text-green-600' },
    { id: 'admin', label: 'Nová rezervace (Admin)', icon: ShieldCheck, color: 'text-stone-700' },
    { id: 'cancel', label: 'Zrušení rezervace (Klient)', icon: XCircle, color: 'text-red-600' },
    { id: 'cancel-admin', label: 'Zrušení rezervace (Admin)', icon: User, color: 'text-orange-600' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-12">
      <div className="flex flex-col lg:flex-row gap-8">
        {/* Sidebar */}
        <div className="w-full lg:w-72 flex-shrink-0">
          <div className="bg-white rounded-2xl shadow-sm border border-stone-200 overflow-hidden">
            <div className="p-4 bg-stone-50 border-b border-stone-200">
              <h3 className="font-bold text-stone-900 flex items-center gap-2">
                <Mail className="h-4 w-4" />
                Typy e-mailů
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
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all ${
                      isSelected 
                        ? 'bg-stone-900 text-white shadow-md' 
                        : 'text-stone-600 hover:bg-stone-100'
                    }`}
                  >
                    <Icon className={`h-4 w-4 ${isSelected ? 'text-white' : type.color}`} />
                    {type.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-6 bg-stone-100 p-4 rounded-xl border border-stone-200">
            <h4 className="text-xs font-bold text-stone-500 uppercase tracking-wider mb-2">Náhledové zařízení</h4>
            <div className="flex gap-2">
              <button 
                onClick={() => setViewMode('desktop')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'desktop' ? 'bg-white text-stone-900 shadow-sm border border-stone-200' : 'text-stone-500 hover:bg-stone-200'
                }`}
              >
                <Monitor className="h-3 w-3" />
                Desktop
              </button>
              <button 
                onClick={() => setViewMode('mobile')}
                className={`flex-1 flex items-center justify-center gap-2 py-2 rounded-lg text-xs font-bold transition-all ${
                  viewMode === 'mobile' ? 'bg-white text-stone-900 shadow-sm border border-stone-200' : 'text-stone-500 hover:bg-stone-200'
                }`}
              >
                <Smartphone className="h-3 w-3" />
                Mobil
              </button>
            </div>
          </div>
        </div>

        {/* Preview Area */}
        <div className="flex-grow">
          <div className="bg-stone-200 rounded-3xl p-4 sm:p-8 flex justify-center items-center h-[900px] border border-stone-300">
            <div 
              className={`bg-white shadow-2xl transition-all duration-300 overflow-hidden ${
                viewMode === 'desktop' ? 'w-full h-full rounded-xl' : 'w-[375px] h-[667px] rounded-[3rem] border-[12px] border-stone-900 shadow-stone-400'
              }`}
            >
              <iframe 
                src={`/api/admin/email-preview?type=${selectedType}`}
                className="w-full h-full border-none"
                title="Email Preview"
              />
            </div>
          </div>
          <p className="mt-4 text-center text-xs text-stone-500">
            Poznámka: Toto je pouze grafický náhled. Skutečné zobrazení se může v různých e-mailových klientech lišit.
          </p>
        </div>
      </div>
    </div>
  );
}
