'use client';

import React, { useState } from 'react';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';
import { isValidCzechBankAccount } from '@vila-hedvika/shared';

/** Short label; the full explanation lives in a native tooltip on hover. */
function FieldLabel({ text, hint }: { text: string; hint?: string }) {
  return (
    <label className="block text-sm font-medium text-stone-700 mb-2">
      <span
        title={hint}
        className={hint ? 'cursor-help underline decoration-dotted decoration-stone-400 underline-offset-4' : undefined}
      >
        {text}
      </span>
    </label>
  );
}

/** Season is stored as MM-DD (the year is irrelevant); date inputs need a full date. */
const SEASON_YEAR = new Date().getFullYear();
const toSeasonDate = (monthDay: string) => `${SEASON_YEAR}-${monthDay}`;
const toMonthDay = (value: FormDataEntryValue | null) => {
  const s = typeof value === 'string' ? value : '';
  return s.length === 10 ? s.slice(5) : s;
};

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
  const singleNightSurchargePct = settingsMap['single_night_surcharge_pct'] || "50";
  const houseRulesCs = settingsMap['house_rules_cs'] || "";
  const houseRulesEn = settingsMap['house_rules_en'] || "";
  const equipmentIncludedCs = settingsMap['equipment_included_cs'] || "";
  const equipmentIncludedEn = settingsMap['equipment_included_en'] || "";
  const contactPhone = settingsMap['contact_phone'] || "";
  const bookingMinDays = settingsMap['booking_min_days_before_arrival'] || "5";
  const paymentDueDays = settingsMap['payment_due_days_before_arrival'] || "10";
  const bookingComRating = settingsMap['booking_com_rating'] || "";
  const bookingComCount = settingsMap['booking_com_count'] || "";
  const checkinTime = settingsMap['checkin_time'] || "16:00";
  const checkoutTime = settingsMap['checkout_time'] || "10:00";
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
      { key: 'single_night_surcharge_pct', value: formData.get('single_night_surcharge_pct') },
      { key: 'bank_account', value: bankAccountValue },
      { key: 'fio_api_token', value: fioTokenValue === "********" ? undefined : fioTokenValue },
      { key: 'season_start', value: toMonthDay(formData.get('season_start')) },
      { key: 'season_end', value: toMonthDay(formData.get('season_end')) },
      { key: 'contact_phone', value: formData.get('contact_phone') },
      { key: 'booking_min_days_before_arrival', value: formData.get('booking_min_days_before_arrival') },
      { key: 'payment_due_days_before_arrival', value: formData.get('payment_due_days_before_arrival') },
      { key: 'booking_com_rating', value: formData.get('booking_com_rating') },
      { key: 'booking_com_count', value: formData.get('booking_com_count') },
      { key: 'checkin_time', value: formData.get('checkin_time') },
      { key: 'checkout_time', value: formData.get('checkout_time') },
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
      toast('Chyba spojení.', 'error');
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
            {/* Row 1: (price + single-night surcharge) | bank account | phone */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <FieldLabel text={t('admin.settings.pricePerNight')} hint={t('admin.settings.pricePerNightHint')} />
                  <input type="number" name="price_per_night" defaultValue={pricePerNight} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
                </div>
                <div>
                  <FieldLabel text={t('admin.settings.singleNightSurcharge')} hint={t('admin.settings.singleNightSurchargeHint')} />
                  <input type="number" min="0" name="single_night_surcharge_pct" defaultValue={singleNightSurchargePct} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
                </div>
              </div>
              <div>
                <FieldLabel text={t('admin.settings.bankAccount')} hint={t('admin.settings.bankAccountHint')} />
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
              </div>
              <div>
                <FieldLabel text={t('admin.settings.contactPhone')} hint={t('admin.settings.contactPhoneHint')} />
                <input type="tel" name="contact_phone" defaultValue={contactPhone} placeholder="+420 733 571 927" className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
            </div>

            {/* Row 2: Fio token | season start | season end */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div>
                <FieldLabel text={t('admin.settings.fioApiToken')} hint={t('admin.settings.fioApiTokenHint')} />
                <input
                  type="password"
                  autoComplete="new-password"
                  value={fioTokenValue}
                  onChange={(e) => setFioTokenValue(e.target.value)}
                  placeholder="Vložte API token z Fio banky"
                  className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none"
                />
              </div>
              <div>
                <FieldLabel text={t('admin.settings.seasonStart')} hint={t('admin.settings.seasonStartHint')} />
                <input type="date" name="season_start" defaultValue={toSeasonDate(seasonStart)} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
              <div>
                <FieldLabel text={t('admin.settings.seasonEnd')} hint={t('admin.settings.seasonEndHint')} />
                <input type="date" name="season_end" defaultValue={toSeasonDate(seasonEnd)} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
            </div>

            {/* Row 3: web booking cutoff | payment due | check-in time | check-out time */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <FieldLabel text={t('admin.settings.bookingMinDays')} hint={t('admin.settings.bookingMinDaysHint')} />
                <input type="number" min="0" name="booking_min_days_before_arrival" defaultValue={bookingMinDays} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
              <div>
                <FieldLabel text={t('admin.settings.paymentDueDays')} hint={t('admin.settings.paymentDueDaysHint')} />
                <input type="number" min="0" name="payment_due_days_before_arrival" defaultValue={paymentDueDays} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
              <div>
                <FieldLabel text={t('admin.settings.checkinTime')} hint={t('admin.settings.checkinTimeHint')} />
                <input type="time" name="checkin_time" defaultValue={checkinTime} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
              <div>
                <FieldLabel text={t('admin.settings.checkoutTime')} hint={t('admin.settings.checkoutTimeHint')} />
                <input type="time" name="checkout_time" defaultValue={checkoutTime} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
            </div>

            {/* Row 4: Booking.com score | number of ratings */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              <div>
                <FieldLabel text={t('admin.settings.bookingComRating')} hint={t('admin.settings.bookingComHint')} />
                <input type="number" min="1" max="10" step="0.1" name="booking_com_rating" aria-label={t('admin.settings.bookingComRating')} defaultValue={bookingComRating} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
              </div>
              <div>
                <FieldLabel text={t('admin.settings.bookingComCount')} hint={t('admin.settings.bookingComHint')} />
                <input type="number" min="1" step="1" name="booking_com_count" aria-label={t('admin.settings.bookingComCount')} defaultValue={bookingComCount} className="w-full px-4 py-2 border border-stone-300 rounded-md focus:ring-2 focus:ring-stone-500 outline-none" />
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
