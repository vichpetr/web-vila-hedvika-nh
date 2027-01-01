'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import { OPEN_SETTINGS_EVENT } from '@/lib/analytics';
import { FORMATTED_ADDRESS, NAP } from '@/lib/business';

export default function Footer({ lang, phone }: { lang: string; phone?: string }) {
  const t = getTranslations(lang as any);
  const pathname = usePathname();
  const contactPhone = phone || NAP.phone;
  const linkClass = 'inline-flex min-h-11 items-center text-stone-900 underline-offset-4 hover:underline';

  if (pathname.startsWith(`/${lang}/admin`)) return null;

  return (
    <footer className="border-t border-stone-200 bg-white pb-24 lg:pb-0">
      <div className="mx-auto max-w-[1240px] px-5 py-10 sm:px-6 lg:px-8">
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_auto]">
          {/* Visible NAP: Google pairs the site with the Business Profile on an exact
              match, so this must stay identical to the JSON-LD address. */}
          <address className="contents not-italic">
            <div>
              <p className="text-lg font-bold text-stone-900">{NAP.name}</p>
              <p className="mt-2 text-stone-900">{FORMATTED_ADDRESS}</p>
            </div>
            <div className="flex flex-col">
              <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className={linkClass}>{contactPhone}</a>
              <a href={`mailto:${NAP.email}`} className={linkClass}>{NAP.email}</a>
            </div>
          </address>
          <div className="flex flex-col">
            <Link href={`/${lang}/rules`} className={linkClass}>{t('nav.rules')}</Link>
            <Link href={`/${lang}/privacy`} className={linkClass}>{t('privacy.title')}</Link>
            <button type="button" onClick={() => window.dispatchEvent(new Event(OPEN_SETTINGS_EVENT))} className={`${linkClass} cursor-pointer text-left`}>{t('analytics.settings')}</button>
            <a href="/api/auth/login/google" className={linkClass}>{t('nav.myReservations')}</a>
          </div>
          <div className="flex flex-col">
            {NAP.socialProfiles.map(({ name, url }) => (
              <a key={name} href={url} target="_blank" rel="noopener noreferrer" className={linkClass}>{name}</a>
            ))}
          </div>
        </div>
        <p className="mt-8 text-sm text-stone-500">
          &copy; {new Date().getFullYear()} {NAP.name}, {NAP.addressLocality}. {t('hero.subtitle')}
        </p>
      </div>
    </footer>
  );
}
