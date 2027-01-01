'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import type { Lang } from '@/lib/site';
import {
  clearAnalyticsCookies, isMeasured, OPEN_SETTINGS_EVENT, readConsent, saveConsent, trackEvent, trackPage,
  type Consent,
} from '@/lib/analytics';

export default function Analytics({ lang }: { lang: Lang }) {
  const t = getTranslations(lang);
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const rejectRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!isMeasured(pathname)) {
      setOpen(false);
      return;
    }
    const consent = readConsent();
    setOpen(consent === null);
    if (consent === 'granted') trackPage();
    else clearAnalyticsCookies();
  }, [pathname]);

  useEffect(() => {
    const onSettings = () => {
      setOpen(true);
      requestAnimationFrame(() => rejectRef.current?.focus());
    };
    const onClick = (event: MouseEvent) => {
      const href = event.target instanceof Element ? event.target.closest('a')?.getAttribute('href') ?? '' : '';
      if (href.startsWith('tel:')) trackEvent('contact_click', { contact_method: 'phone' });
      if (href.startsWith('mailto:')) trackEvent('contact_click', { contact_method: 'email' });
    };
    window.addEventListener(OPEN_SETTINGS_EVENT, onSettings);
    document.addEventListener('click', onClick);
    return () => {
      window.removeEventListener(OPEN_SETTINGS_EVENT, onSettings);
      document.removeEventListener('click', onClick);
    };
  }, []);

  if (!open) return null;

  const choose = (value: Consent) => {
    setOpen(false);
    saveConsent(value);
  };

  return (
    <section
      aria-labelledby="analytics-title"
      className="fixed inset-x-4 bottom-4 z-50 max-h-[75dvh] max-w-xl overflow-y-auto rounded-xl border border-stone-400 bg-white p-5 shadow-lg lg:left-auto"
    >
      <h2 id="analytics-title" className="text-lg font-bold text-stone-900">{t('analytics.title')}</h2>
      <p className="mt-1 text-stone-700">
        {t('analytics.text')}{' '}
        <Link href={`/${lang}/privacy#analytics`} className="font-semibold text-brand underline underline-offset-4">{t('analytics.more')}</Link>
      </p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button ref={rejectRef} type="button" onClick={() => choose('denied')} className="btn btn-outline flex-1 whitespace-nowrap px-3">{t('analytics.reject')}</button>
        <button type="button" onClick={() => choose('granted')} className="btn btn-outline flex-1 whitespace-nowrap px-3">{t('analytics.accept')}</button>
      </div>
    </section>
  );
}
