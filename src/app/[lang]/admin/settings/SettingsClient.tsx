'use client';

import React, { useState } from 'react';
import { useTranslations } from '@/i18n/utils';

export default function SettingsClient({ settingsMap, lang }: { settingsMap: Record<string, string>, lang: string }) {
  const t = useTranslations(lang as any);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);

  const emailTemplate = settingsMap['email_template'] || "";
  const seasonStart = settingsMap['season_start'] || "04-01";
  const seasonEnd = settingsMap['season_end'] || "09-30";
  const pricePerNight = settingsMap['price_per_night'] || "3500";
  const houseRulesCs = settingsMap['house_rules_cs'] || "";
  const houseRulesEn = settingsMap['house_rules_en'] || "";
  const equipmentIncludedCs = settingsMap['equipment_included_cs'] || "";
  const equipmentIncludedEn = settingsMap['equipment_included_en'] || "";
  const equipmentExtraCs = settingsMap['equipment_extra_cs'] || "";
  const equipmentExtraEn = settingsMap['equipment_extra_en'] || "";
  const cancellationFeeDays = settingsMap['cancellation_fee_days'] || "14";

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSaving(true);
    setSaveMessage(null);

    const formData = new FormData(e.currentTarget);
    const data = [
      { key: 'price_per_night', value: formData.get('price_per_night') },
      { key: 'season_start', value: formData.get('season_start') },
      { key: 'season_end', value: formData.get('season_end') },
      { key: 'cancellation_fee_days', value: formData.get('cancellation_fee_days') },
      { key: 'house_rules_cs', value: formData.get('house_rules_cs') },
      { key: 'house_rules_en', value: formData.get('house_rules_en') },
      { key: 'equipment_included_cs', value: formData.get('equipment_included_cs') },
      { key: 'equipment_included_en', value: formData.get('equipment_included_en') },
      { key: 'equipment_extra_cs', value: formData.get('equipment_extra_cs') },
      { key: 'equipment_extra_en', value: formData.get('equipment_extra_en') },
      { key: 'email_template', value: formData.get('email_template') },
    ];

    try {
      const response = await fetch('/api/admin/update-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        setSaveMessage({ text: t('admin.settings.saveSuccess'), type: 'success' });
        setTimeout(() => setSaveMessage(null), 3000);
      } else {
        setSaveMessage({ text: t('admin.settings.saveError'), type: 'error' });
      }
    } catch (err) {
      alert('Chyba spojení.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white p-8 rounded-xl shadow-sm border border-stone-200">
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.general')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.pricePerNight')}</label>
              <input type="number" name="price_per_night" defaultValue={pricePerNight} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.seasonStart')}</label>
              <input type="text" name="season_start" defaultValue={seasonStart} placeholder="04-01" className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.seasonEnd')}</label>
              <input type="text" name="season_end" defaultValue={seasonEnd} placeholder="09-30" className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
            </div>
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.cancellationDays')}</label>
              <input type="number" name="cancellation_fee_days" defaultValue={cancellationFeeDays} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.equipment')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <h3 className="font-medium text-stone-900">{t('admin.settings.included')}</h3>
              <label className="block text-[10px] text-stone-400 -mb-3">{t('admin.settings.langCs')} ({t('admin.settings.langNote')})</label>
              <textarea name="equipment_included_cs" rows={5} defaultValue={equipmentIncludedCs} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm" />
              <label className="block text-[10px] text-stone-400 -mb-3">{t('admin.settings.langEn')}</label>
              <textarea name="equipment_included_en" rows={5} defaultValue={equipmentIncludedEn} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm" />
            </div>
            <div className="space-y-4">
              <h3 className="font-medium text-stone-900">{t('admin.settings.extra')}</h3>
              <label className="block text-[10px] text-stone-400 -mb-3">{t('admin.settings.langCs')}</label>
              <textarea name="equipment_extra_cs" rows={5} defaultValue={equipmentExtraCs} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm" />
              <label className="block text-[10px] text-stone-400 -mb-3">{t('admin.settings.langEn')}</label>
              <textarea name="equipment_extra_en" rows={5} defaultValue={equipmentExtraEn} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.rules')}</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs text-stone-400 mb-1">{t('admin.settings.langCs')}</label>
              <textarea name="house_rules_cs" rows={8} defaultValue={houseRulesCs} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-sans text-sm" />
            </div>
            <div>
              <label className="block text-xs text-stone-400 mb-1">{t('admin.settings.langEn')}</label>
              <textarea name="house_rules_en" rows={8} defaultValue={houseRulesEn} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-sans text-sm" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.email')}</h2>
          <textarea name="email_template" rows={8} defaultValue={emailTemplate} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-mono text-sm" />
        </div>
        
        <div className="flex items-center gap-4 pt-4">
          <button type="submit" disabled={isSaving} className="bg-stone-800 text-white px-8 py-3 rounded-md font-semibold hover:bg-stone-700 transition-colors shadow-md disabled:opacity-50">
            {isSaving ? t('common.saving') : t('admin.settings.save')}
          </button>
          {saveMessage && (
            <div className={`px-4 py-2 rounded-md text-sm font-medium ${saveMessage.type === 'success' ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
              {saveMessage.text}
            </div>
          )}
        </div>
      </form>
    </div>
  );
}
