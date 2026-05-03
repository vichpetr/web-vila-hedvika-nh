'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useTranslations } from '@/i18n/utils';

interface Props {
  email: string;
  lang: 'cs' | 'en';
}

export default function AdminDashboardHeader({ email, lang }: Props) {
  const t = useTranslations(lang);
  const pathname = usePathname();

  const tabs = [
    { label: t('admin.tabs.settings'), href: `/${lang}/admin/settings` },
    { label: t('admin.tabs.users'), href: `/${lang}/admin/users` },
    { label: t('admin.tabs.reservations'), href: `/${lang}/admin` },
    { label: t('admin.tabs.emails'), href: `/${lang}/admin/emails` },
    { label: t('admin.tabs.reports'), href: `/${lang}/admin/reports` },
    { label: t('admin.tabs.myReservations'), href: `/${lang}/admin/my-reservations` },
    { label: t('nav.payments'), href: `/${lang}/admin/payments` },
    { label: t('admin.tabs.audit'), href: `/${lang}/admin/audit` },
  ];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-8">
        <h1 className="text-2xl md:text-3xl font-bold text-stone-900">{t('admin.title')}</h1>
        <div className="hidden sm:flex items-center gap-4">
          <span className="text-xs md:text-sm text-stone-600">{t('admin.loggedInAs')}: <strong>{email}</strong></span>
        </div>
      </div>

      {/* Admin Tabs */}
      <div className="flex space-x-1 bg-stone-200/50 p-1 rounded-xl mb-8 w-full overflow-x-auto no-scrollbar">
        {tabs.map((tab) => {
          const isActive = pathname === tab.href;
          return (
            <Link 
              key={tab.href}
              href={tab.href} 
              className={`${
                isActive ? 'bg-white text-stone-900 font-bold shadow-sm' : 'text-stone-600 hover:text-stone-900 font-medium'
              } px-6 py-2 rounded-lg text-sm transition-all whitespace-nowrap`}
            >
              {tab.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
