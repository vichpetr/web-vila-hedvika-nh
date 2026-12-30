'use client';

import { useState } from 'react';
import { getTranslations } from '@/i18n/utils';
import { toast } from '@/components/Toaster';

export default function EmailLanguage({ lang, initial }: { lang: string; initial: string | null }) {
  const t = getTranslations(lang as any);
  const [value, setValue] = useState(initial ?? '');

  const save = async (next: string) => {
    const previous = value;
    setValue(next);
    const response = await fetch('/api/account/language', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lang: next }),
    }).catch(() => null);
    if (response?.ok) {
      toast(t('account.emailLangSaved'), 'success');
    } else {
      setValue(previous);
      toast(t('account.emailLangError'), 'error');
    }
  };

  return (
    <label className="mb-10 block max-w-sm font-semibold text-stone-900">
      {t('account.emailLang')}
      <select value={value} onChange={e => save(e.target.value)} className="field mt-1.5 min-h-11 font-normal">
        <option value="">{t('account.emailLangAuto')}</option>
        <option value="cs">Čeština</option>
        <option value="en">English</option>
      </select>
    </label>
  );
}
