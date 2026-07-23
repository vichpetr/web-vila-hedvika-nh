'use client';

import React, { useState } from 'react';
import { getTranslations } from '@/i18n/utils';
import { isValidCzechBankAccount } from '@vila-hedvika/shared';

export default function SettingsClient({ settingsMap, lang }: { settingsMap: Record<string, string>, lang: string }) {
  const t = getTranslations(lang as any);
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  const [bankAccountValue, setBankAccountValue] = useState(settingsMap['bank_account'] || "");
  const [fioTokenValue, setFioTokenValue] = useState(settingsMap['fio_api_token'] ? "********" : "");
  const [isBankValid, setIsBankValid] = useState(isValidCzechBankAccount(settingsMap['bank_account'] || ""));

  const emailTemplate = settingsMap['email_template'] || "";
  const emailTemplateEn = settingsMap['email_template_en'] || "";
  const seasonStart = settingsMap['season_start'] || "04-01";
  const seasonEnd = settingsMap['season_end'] || "09-30";
  // Empty when unset, so it's visibly missing rather than pre-filled with a stale number
  // an admin might save by accident.
  const pricePerNight = settingsMap['price_per_night'] || "";
  const houseRulesCs = settingsMap['house_rules_cs'] || "";
  const houseRulesEn = settingsMap['house_rules_en'] || "";
  const equipmentIncludedCs = settingsMap['equipment_included_cs'] || "";
  const equipmentIncludedEn = settingsMap['equipment_included_en'] || "";
  const cancellationFeeDays = settingsMap['cancellation_fee_days'] || "14";
  const contactPhone = settingsMap['contact_phone'] || "";
  const bookingMinDays = settingsMap['booking_min_days_before_arrival'] || "5";
  const paymentDueDays = settingsMap['payment_due_days_before_arrival'] || "10";
  const paidEmailInfoCs = settingsMap['paid_email_info_cs'] || "";
  const paidEmailInfoEn = settingsMap['paid_email_info_en'] || "";

  const handleBankChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBankAccountValue(val);
    setIsBankValid(val === "" || isValidCzechBankAccount(val));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isBankValid) {
      setSaveMessage({ text: 'Opravte prosím chyby ve formuláři.', type: 'error' });
      return;
    }

    setIsSaving(true);
    setSaveMessage(null);

    const formData = new FormData(e.currentTarget);
    const data = [
      { key: 'price_per_night', value: formData.get('price_per_night') },
      { key: 'bank_account', value: bankAccountValue },
      { key: 'fio_api_token', value: fioTokenValue === "********" ? undefined : fioTokenValue },
      { key: 'season_start', value: formData.get('season_start') },
      { key: 'season_end', value: formData.get('season_end') },
      { key: 'cancellation_fee_days', value: formData.get('cancellation_fee_days') },
      { key: 'contact_phone', value: formData.get('contact_phone') },
      { key: 'booking_min_days_before_arrival', value: formData.get('booking_min_days_before_arrival') },
      { key: 'payment_due_days_before_arrival', value: formData.get('payment_due_days_before_arrival') },
      { key: 'paid_email_info_cs', value: formData.get('paid_email_info_cs') },
      { key: 'paid_email_info_en', value: formData.get('paid_email_info_en') },
      { key: 'house_rules_cs', value: formData.get('house_rules_cs') },
      { key: 'house_rules_en', value: formData.get('house_rules_en') },
      { key: 'equipment_included_cs', value: formData.get('equipment_included_cs') },
      { key: 'equipment_included_en', value: formData.get('equipment_included_en') },
      { key: 'email_template', value: formData.get('email_template') },
      { key: 'email_template_en', value: formData.get('email_template_en') },
    ].filter(item => item.value !== undefined);

    try {
      const response = await fetch('/api/admin/update-settings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });

      if (response.ok) {
        setSaveMessage({ text: t('admin.settings.saveSuccess'), type: 'success' });
        if (fioTokenValue !== "********" && fioTokenValue !== "") {
           setFioTokenValue("********");
        }
        setTimeout(() => setSaveMessage(null), 3000);
      } else {
        const errorData = await response.json() as any;
        setSaveMessage({ 
          text: errorData.message || t('admin.settings.saveError'), 
          type: 'error' 
        });
      }
    } catch (err) {
      alert('Chyba spojení.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="bg-white p-4 sm:p-8 rounded-xl shadow-sm border border-stone-200 w-full">
      <form onSubmit={handleSubmit} className="space-y-8">
        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.general')}</h2>
          <div className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.pricePerNight')}</label>
                <input type="number" name="price_per_night" defaultValue={pricePerNight} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.bankAccount')}</label>
                <input 
                  type="text" 
                  name="bank_account" 
                  value={bankAccountValue}
                  onChange={handleBankChange}
                  placeholder="12-34567890/0100"
                  className={`w-full px-4 py-2 border rounded-md focus:ring-2 outline-none transition-colors ${
                    isBankValid 
                      ? 'border-stone-300 focus:ring-stone-500' 
                      : 'border-red-500 focus:ring-red-500 bg-red-50 text-red-900'
                  }`}
                />
                {!isBankValid && (
                  <p className="text-[10px] text-red-600 mt-1 font-bold">
                    {t('admin.settings.invalidAccount')}
                  </p>
                )}
                <p className="text-[10px] text-stone-400 mt-1">{t('admin.settings.bankAccountHint')}</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.contactPhone')}</label>
                <input type="tel" name="contact_phone" defaultValue={contactPhone} placeholder="+420 733 571 927" className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
                <p className="text-[10px] text-stone-400 mt-1">{t('admin.settings.contactPhoneHint')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.fioApiToken')}</label>
                <input 
                  type="password" 
                  autoComplete="new-password"
                  value={fioTokenValue}
                  onChange={(e) => setFioTokenValue(e.target.value)}
                  placeholder="Vložte API token z Fio banky"
                  className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" 
                />
                <p className="text-[10px] text-stone-400 mt-1">{t('admin.settings.fioApiTokenHint')}</p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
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

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.bookingMinDays')}</label>
                <input type="number" min="0" name="booking_min_days_before_arrival" defaultValue={bookingMinDays} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
                <p className="text-[10px] text-stone-400 mt-1">{t('admin.settings.bookingMinDaysHint')}</p>
              </div>
              <div>
                <label className="block text-sm font-medium text-stone-700 mb-2">{t('admin.settings.paymentDueDays')}</label>
                <input type="number" min="0" name="payment_due_days_before_arrival" defaultValue={paymentDueDays} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
                <p className="text-[10px] text-stone-400 mt-1">{t('admin.settings.paymentDueDaysHint')}</p>
              </div>
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.paidInfo')}</h2>
          <p className="text-xs text-stone-500 mb-4">{t('admin.settings.paidInfoNote')}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs text-stone-400 mb-1">{t('admin.settings.langCs')}</label>
              <textarea name="paid_email_info_cs" rows={5} defaultValue={paidEmailInfoCs} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-sans text-sm" />
            </div>
            <div>
              <label className="block text-xs text-stone-400 mb-1">{t('admin.settings.langEn')}</label>
              <textarea name="paid_email_info_en" rows={5} defaultValue={paidEmailInfoEn} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-sans text-sm" />
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="text-xl font-semibold text-stone-800 border-b pb-2">{t('admin.settings.equipment')}</h2>
          <div className="space-y-4">
            <h3 className="font-medium text-stone-900">{t('admin.settings.included')}</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <label className="block text-xs text-stone-400 mb-2">{t('admin.settings.langCs')} ({t('admin.settings.langNote')})</label>
                <textarea name="equipment_included_cs" rows={6} defaultValue={equipmentIncludedCs} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm" />
              </div>
              <div>
                <label className="block text-xs text-stone-400 mb-2">{t('admin.settings.langEn')}</label>
                <textarea name="equipment_included_en" rows={6} defaultValue={equipmentIncludedEn} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none text-sm" />
              </div>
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
          <p className="text-xs text-stone-500 mb-4">{t('admin.settings.emailNote')}</p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs text-stone-400 mb-1">{t('admin.settings.langCs')}</label>
              <textarea name="email_template" rows={12} defaultValue={emailTemplate} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-mono text-sm" />
            </div>
            <div>
              <label className="block text-xs text-stone-400 mb-1">{t('admin.settings.langEn')}</label>
              <textarea name="email_template_en" rows={12} defaultValue={emailTemplateEn} className="w-full px-4 py-3 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none font-mono text-sm" />
            </div>
          </div>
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
