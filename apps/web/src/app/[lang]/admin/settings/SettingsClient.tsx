'use client';

import React, { useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import { COLOR_SCHEMES, findScheme, schemeVars } from '@vila-hedvika/shared/color-schemes';
import { toast } from '@/components/Toaster';
import { isValidCzechBankAccount } from '@vila-hedvika/shared';

function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block font-semibold text-stone-900">{label}</span>
      {children}
      {hint && <span className="mt-1.5 block text-sm leading-snug text-stone-500">{hint}</span>}
    </label>
  );
}

function Group({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="panel grid gap-x-10 gap-y-5 p-5 sm:p-6 xl:grid-cols-[260px_minmax(0,1fr)]">
      <div>
        <h2 className="text-xl font-bold text-stone-900">{title}</h2>
        {note && <p className="mt-1.5 text-stone-500">{note}</p>}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

const TABS = ['price', 'payments', 'house', 'arrival', 'look'] as const;

const previewScheme = (id: string) => {
  for (const [name, value] of Object.entries(schemeVars(findScheme(id)))) document.documentElement.style.setProperty(name, value);
};

/** Season is stored as MM-DD (the year is irrelevant); date inputs need a full date. */
const SEASON_YEAR = new Date().getFullYear();
const toSeasonDate = (monthDay: string) => `${SEASON_YEAR}-${monthDay}`;
const toMonthDay = (value: FormDataEntryValue | null) => {
  const s = typeof value === 'string' ? value : '';
  return s.length === 10 ? s.slice(5) : s;
};

export default function SettingsClient({ settingsMap, lang }: { settingsMap: Record<string, string>, lang: string }) {
  const t = getTranslations(lang as any);
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<{ text: string, type: 'success' | 'error' } | null>(null);
  const [bankAccountValue, setBankAccountValue] = useState(settingsMap['bank_account'] || "");
  const [fioTokenValue, setFioTokenValue] = useState(settingsMap['fio_api_token'] ? "********" : "");
  const [isBankValid, setIsBankValid] = useState(!settingsMap['bank_account'] || isValidCzechBankAccount(settingsMap['bank_account']));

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
  const checkinTime = settingsMap['checkin_time'] || "16:00";
  const checkoutTime = settingsMap['checkout_time'] || "10:00";
  const paidEmailInfoCs = settingsMap['paid_email_info_cs'] || "";
  const paidEmailInfoEn = settingsMap['paid_email_info_en'] || "";

  const colorScheme = findScheme(settingsMap['color_scheme']).id;

  const [tab, setTab] = useState<typeof TABS[number]>('price');
  const [changes, setChanges] = useState(0);
  const formRef = useRef<HTMLFormElement>(null);
  const saved = useRef<Record<string, string>>({});

  const readForm = () =>
    Object.fromEntries(new FormData(formRef.current!).entries()) as Record<string, string>;
  const countChanges = () => {
    const current = readForm();
    setChanges(Object.keys(current).filter(key => current[key] !== saved.current[key]).length);
  };

  // Not onChange on the radios: React skips it for a scheme picked again after discard().
  const handleInput = (e: React.FormEvent<HTMLFormElement>) => {
    const field = e.target as HTMLInputElement;
    if (field.name === 'color_scheme') previewScheme(field.value);
    countChanges();
  };

  useEffect(() => {
    saved.current = readForm();
    // A scheme tried out but not saved must not stay on when the admin leaves the page.
    return () => previewScheme(saved.current.color_scheme);
  }, []);

  // Leaving with unsaved edits loses them silently otherwise.
  useEffect(() => {
    if (!changes) return;
    const warn = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [changes]);

  const discard = () => {
    for (const [name, value] of Object.entries(saved.current)) {
      const field = formRef.current?.elements.namedItem(name) as HTMLInputElement | HTMLTextAreaElement | null;
      if (field) field.value = value;
    }
    setBankAccountValue(saved.current.bank_account);
    setIsBankValid(!saved.current.bank_account || isValidCzechBankAccount(saved.current.bank_account));
    setFioTokenValue(saved.current.fio_api_token);
    previewScheme(saved.current.color_scheme);
    setSaveMessage(null);
    setChanges(0);
  };

  const handleBankChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setBankAccountValue(val);
    setIsBankValid(val === "" || isValidCzechBankAccount(val));
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    
    if (!isBankValid) {
      setTab('payments');
      setSaveMessage({ text: t('admin.settings.fixErrors'), type: 'error' });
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
      { key: 'checkin_time', value: formData.get('checkin_time') },
      { key: 'checkout_time', value: formData.get('checkout_time') },
      { key: 'paid_email_info_cs', value: formData.get('paid_email_info_cs') },
      { key: 'paid_email_info_en', value: formData.get('paid_email_info_en') },
      { key: 'house_rules_cs', value: formData.get('house_rules_cs') },
      { key: 'house_rules_en', value: formData.get('house_rules_en') },
      { key: 'equipment_included_cs', value: formData.get('equipment_included_cs') },
      { key: 'equipment_included_en', value: formData.get('equipment_included_en') },
      { key: 'color_scheme', value: formData.get('color_scheme') },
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
        saved.current = Object.fromEntries([...formData.entries()].map(([key, value]) => [key, String(value)]));
        if (saved.current.fio_api_token) saved.current.fio_api_token = '********';
        // Fields stay editable while saving, so keep counting what was typed meanwhile.
        const current = readForm();
        setChanges(Object.keys(current).filter(key => current[key] !== String(formData.get(key))).length);
        router.refresh();
        if (fioTokenValue !== "********" && fioTokenValue !== "") {
           setFioTokenValue(value => value === fioTokenValue ? "********" : value);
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
      toast(t('admin.connectionError'), 'error');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <form ref={formRef} onSubmit={handleSubmit} onInput={handleInput} className="pb-24">
      <div role="tablist" className="mb-5 flex gap-2 overflow-x-auto p-1 -m-1">
        {TABS.map(key => (
          <button key={key} type="button" role="tab" id={`settings-tab-${key}`} aria-selected={tab === key} aria-controls={`settings-${key}`} onClick={() => setTab(key)} className={`btn shrink-0 px-4 ${tab === key ? 'btn-primary' : 'btn-outline'}`}>
            {t(`admin.settings.tab.${key}`)}
          </button>
        ))}
      </div>

      {/* Hidden tabs stay mounted: one save always sends the whole form. */}
      <div role="tabpanel" id="settings-price" aria-labelledby="settings-tab-price" hidden={tab !== 'price'} className="space-y-5">
        <Group title={t('admin.settings.group.price')} note={t('admin.settings.group.priceNote')}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('admin.settings.pricePerNight')} hint={t('admin.settings.pricePerNightHint')}>
                <input type="number" name="price_per_night" defaultValue={pricePerNight} className="field" />
              </Field>
              <Field label={t('admin.settings.singleNightSurcharge')} hint={t('admin.settings.singleNightSurchargeHint')}>
                <input type="number" name="single_night_surcharge_pct" defaultValue={singleNightSurchargePct} min="0" className="field" />
              </Field>
            </div>
        </Group>
        <Group title={t('admin.settings.group.season')} note={t('admin.settings.group.seasonNote')}>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={t('admin.settings.seasonStart')} hint={t('admin.settings.seasonStartHint')}>
                <input type="date" name="season_start" defaultValue={toSeasonDate(seasonStart)} className="field" />
              </Field>
              <Field label={t('admin.settings.seasonEnd')} hint={t('admin.settings.seasonEndHint')}>
                <input type="date" name="season_end" defaultValue={toSeasonDate(seasonEnd)} className="field" />
              </Field>
              <Field label={t('admin.settings.bookingMinDays')} hint={t('admin.settings.bookingMinDaysHint')}>
                <input type="number" name="booking_min_days_before_arrival" defaultValue={bookingMinDays} min="0" className="field" />
              </Field>
            </div>
        </Group>
        <Group title={t('admin.settings.group.stay')} note={t('admin.settings.group.stayNote')}>
            <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              <Field label={t('admin.settings.checkinTime')} hint={t('admin.settings.checkinTimeHint')}>
                <input type="time" name="checkin_time" defaultValue={checkinTime} className="field" />
              </Field>
              <Field label={t('admin.settings.checkoutTime')} hint={t('admin.settings.checkoutTimeHint')}>
                <input type="time" name="checkout_time" defaultValue={checkoutTime} className="field" />
              </Field>
              <Field label={t('admin.settings.contactPhone')} hint={t('admin.settings.contactPhoneHint')}>
                <input type="tel" name="contact_phone" defaultValue={contactPhone} placeholder="+420 733 571 927" className="field" />
              </Field>
            </div>
        </Group>
      </div>

      <div role="tabpanel" id="settings-payments" aria-labelledby="settings-tab-payments" hidden={tab !== 'payments'} className="space-y-5">
        <Group title={t('admin.settings.group.bank')} note={t('admin.settings.group.bankNote')}>
            <div className="grid gap-5 sm:grid-cols-2">
              <Field label={t('admin.settings.bankAccount')} hint={t('admin.settings.bankAccountHint')}>
                <input
                  type="text"
                  name="bank_account"
                  value={bankAccountValue}
                  onChange={handleBankChange}
                  aria-invalid={!isBankValid}
                  placeholder="12-34567890/0100"
                  className={`field ${isBankValid ? '' : 'border-red-700'}`}
                />
                {!isBankValid && <span role="alert" className="mt-1.5 block text-sm font-semibold text-red-700">{t('admin.settings.invalidAccount')}</span>}
              </Field>
              <Field label={t('admin.settings.paymentDueDays')} hint={t('admin.settings.paymentDueDaysHint')}>
                <input type="number" name="payment_due_days_before_arrival" defaultValue={paymentDueDays} min="0" className="field" />
              </Field>
              <Field label={t('admin.settings.fioApiToken')} hint={t('admin.settings.fioApiTokenHint')}>
                <input
                  type="password"
                  name="fio_api_token"
                  autoComplete="new-password"
                  value={fioTokenValue}
                  onChange={(e) => setFioTokenValue(e.target.value)}
                  placeholder={t('admin.settings.fioPlaceholder')}
                  className="field"
                />
              </Field>
            </div>
        </Group>
      </div>

      <div role="tabpanel" id="settings-house" aria-labelledby="settings-tab-house" hidden={tab !== 'house'} className="space-y-5">
        <Group title={t('admin.settings.equipment')} note={`${t('admin.settings.included')} (${t('admin.settings.langNote')})`}>
            <div className="grid gap-5 lg:grid-cols-2">
              <Field label={t('admin.settings.langCs')}>
                <textarea name="equipment_included_cs" rows={7} defaultValue={equipmentIncludedCs} className="field" />
              </Field>
              <Field label={t('admin.settings.langEn')}>
                <textarea name="equipment_included_en" rows={7} defaultValue={equipmentIncludedEn} className="field" />
              </Field>
            </div>
        </Group>
        <Group title={t('admin.settings.rules')}>
            <div className="grid gap-5 lg:grid-cols-2">
              <Field label={t('admin.settings.langCs')}>
                <textarea name="house_rules_cs" rows={10} defaultValue={houseRulesCs} className="field" />
              </Field>
              <Field label={t('admin.settings.langEn')}>
                <textarea name="house_rules_en" rows={10} defaultValue={houseRulesEn} className="field" />
              </Field>
            </div>
        </Group>
      </div>

      <div role="tabpanel" id="settings-arrival" aria-labelledby="settings-tab-arrival" hidden={tab !== 'arrival'} className="space-y-5">
        <Group title={t('admin.settings.paidInfo')} note={t('admin.settings.paidInfoNote')}>
            <div className="grid gap-5 lg:grid-cols-2">
              <Field label={t('admin.settings.langCs')}>
                <textarea name="paid_email_info_cs" rows={6} defaultValue={paidEmailInfoCs} className="field" />
              </Field>
              <Field label={t('admin.settings.langEn')}>
                <textarea name="paid_email_info_en" rows={6} defaultValue={paidEmailInfoEn} className="field" />
              </Field>
            </div>
        </Group>
        <Group title={t('admin.settings.email')} note={t('admin.settings.emailNote')}>
            <div className="grid gap-5 lg:grid-cols-2">
              <Field label={t('admin.settings.langCs')}>
                <textarea name="email_template" rows={14} defaultValue={emailTemplate} className="field" />
              </Field>
              <Field label={t('admin.settings.langEn')}>
                <textarea name="email_template_en" rows={14} defaultValue={emailTemplateEn} className="field" />
              </Field>
            </div>
        </Group>
      </div>

      <div role="tabpanel" id="settings-look" aria-labelledby="settings-tab-look" hidden={tab !== 'look'} className="space-y-5">
        <Group title={t('admin.settings.group.colors')} note={t('admin.settings.group.colorsNote')}>
          <fieldset className="grid gap-3 sm:grid-cols-2">
            <legend className="sr-only">{t('admin.settings.group.colors')}</legend>
            {COLOR_SCHEMES.map(({ id, colors }) => (
              <label key={id} className="flex min-h-16 cursor-pointer items-center gap-4 rounded-md border border-stone-200 px-4 py-3 hover:bg-stone-50 has-[:checked]:border-brand has-[:checked]:bg-tint has-[:checked]:font-semibold">
                <input type="radio" name="color_scheme" value={id} defaultChecked={id === colorScheme} className="size-5 shrink-0 accent-brand" />
                <span aria-hidden="true" className="flex h-9 w-20 shrink-0 overflow-hidden rounded-[3px] border border-stone-300">
                  <span className="flex-[2]" style={{ background: colors.surface }} />
                  <span className="flex-1" style={{ background: colors.tint }} />
                  <span className="flex-1" style={{ background: colors.brand }} />
                </span>
                <span className="leading-tight text-stone-900">{t(`colorScheme.${id}`)}</span>
              </label>
            ))}
          </fieldset>
        </Group>
      </div>

      {(changes > 0 || saveMessage) && (
        <div className="fixed inset-x-0 bottom-16 z-30 flex flex-wrap items-center justify-between gap-3 border-t border-stone-200 bg-white px-4 py-3 sm:px-6 lg:bottom-0 lg:left-[232px] lg:px-9">
          <p role="status" className={saveMessage?.type === 'error' ? 'font-semibold text-red-700' : 'text-stone-900'}>
            {saveMessage ? saveMessage.text : t('admin.settings.unsaved').replace('{count}', String(changes))}
          </p>
          {changes > 0 && (
            <div className="flex gap-2.5">
              <button type="button" onClick={discard} disabled={isSaving} className="btn btn-outline">{t('admin.settings.discard')}</button>
              <button type="submit" disabled={isSaving} className="btn btn-primary">{isSaving ? t('common.saving') : t('admin.settings.saveChanges')}</button>
            </div>
          )}
        </div>
      )}
    </form>
  );
}
