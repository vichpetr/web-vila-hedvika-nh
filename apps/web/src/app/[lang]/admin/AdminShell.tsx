'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { LogOut } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';

interface Props {
  lang: string;
  email: string;
  children: React.ReactNode;
}

export default function AdminShell({ lang, email, children }: Props) {
  const t = getTranslations(lang as any);
  const pathname = usePathname();
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  const base = `/${lang}/admin`;

  useEffect(() => setIsMoreOpen(false), [pathname]);

  const operations = [
    { href: base, label: t('admin.nav.overview') },
    { href: `${base}/reservations`, label: t('admin.tabs.reservations') },
    { href: `${base}/payments`, label: t('nav.payments') },
  ];
  const groups = [
    { title: t('admin.nav.operations'), items: operations },
    {
      title: t('admin.nav.web'),
      items: [
        { href: `${base}/settings`, label: t('admin.nav.settings') },
        { href: `${base}/emails`, label: t('admin.tabs.emails') },
      ],
    },
    {
      title: t('admin.nav.management'),
      items: [
        { href: `${base}/reports`, label: t('admin.tabs.reports') },
        { href: `${base}/users`, label: t('admin.tabs.users') },
        { href: `${base}/audit`, label: t('admin.tabs.audit') },
        { href: `${base}/my-reservations`, label: t('admin.tabs.myReservations') },
      ],
    },
  ];

  const itemLink = ({ href, label }: { href: string; label: string }) => {
    const active = pathname === href;
    return (
      <Link
        key={href}
        href={href}
        onClick={() => setIsMoreOpen(false)}
        aria-current={active ? 'page' : undefined}
        className={`flex min-h-11 items-center rounded-md px-3.5 font-medium ${active ? 'bg-brand text-white' : 'text-stone-900 hover:bg-tint'}`}
      >
        {label}
      </Link>
    );
  };

  const footerLinks = (
    <div className="space-y-1 border-t border-stone-200 px-3.5 pt-4">
      <Link href={`/${lang}`} className="flex min-h-11 items-center text-brand underline underline-offset-4">{t('admin.nav.showWeb')}</Link>
      <form action="/api/auth/logout" method="POST">
        <button type="submit" className="flex min-h-11 items-center gap-2 text-stone-600 hover:text-brand">
          <LogOut aria-hidden="true" className="h-4 w-4" />
          {t('nav.logout')}
        </button>
      </form>
      <p className="break-all text-sm text-stone-500">{email}</p>
    </div>
  );

  return (
    <div className="min-h-dvh bg-stone-50 lg:grid lg:grid-cols-[232px_minmax(0,1fr)]">
      <aside className="hidden border-r border-stone-200 bg-white lg:block">
        <div className="sticky top-0 flex max-h-dvh flex-col gap-6 overflow-y-auto px-3.5 py-6">
          <Link href={base} className="px-3.5">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Vila Hedvika" width={718} height={272} className="h-16 w-auto" />
          </Link>
          <nav aria-label={t('admin.nav.label')} className="space-y-6">
            {groups.map(group => (
              <div key={group.title}>
                <p className="mb-1.5 px-3.5 text-sm text-stone-500">{group.title}</p>
                <div className="space-y-0.5">{group.items.map(itemLink)}</div>
              </div>
            ))}
          </nav>
          {footerLinks}
        </div>
      </aside>

      <div className="flex min-w-0 flex-col">
        <div className="border-b border-stone-200 bg-white px-4 py-2 lg:hidden">
          <Link href={base} className="inline-block">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Vila Hedvika" width={718} height={272} className="h-12 w-auto" />
          </Link>
        </div>
        <div className="mx-auto w-full max-w-[1240px] px-4 pb-28 pt-6 sm:px-6 lg:px-9 lg:pb-12 lg:pt-8">{children}</div>
      </div>

      {isMoreOpen && (
        <div id="admin-more" className="fixed inset-x-0 bottom-16 z-40 max-h-[70dvh] space-y-5 overflow-y-auto border-t border-stone-200 bg-white px-3 py-5 lg:hidden">
          {groups.slice(1).map(group => (
            <div key={group.title}>
              <p className="mb-1 px-3.5 text-sm text-stone-500">{group.title}</p>
              {group.items.map(itemLink)}
            </div>
          ))}
          {footerLinks}
        </div>
      )}
      <nav aria-label={t('admin.nav.label')} className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-4 border-t border-stone-200 bg-white lg:hidden">
        {operations.map(({ href, label }) => {
          const active = pathname === href && !isMoreOpen;
          return (
            <Link key={href} href={href} aria-current={active ? 'page' : undefined} className={`flex items-center justify-center border-t-[3px] text-[15px] ${active ? 'border-brand font-bold text-brand' : 'border-transparent text-stone-900'}`}>
              {label}
            </Link>
          );
        })}
        <button
          type="button"
          aria-expanded={isMoreOpen}
          aria-controls="admin-more"
          onClick={() => setIsMoreOpen(!isMoreOpen)}
          className={`border-t-[3px] text-[15px] ${isMoreOpen || !operations.some(o => o.href === pathname) ? 'border-brand font-bold text-brand' : 'border-transparent text-stone-900'}`}
        >
          {t('admin.nav.more')}
        </button>
      </nav>
    </div>
  );
}
