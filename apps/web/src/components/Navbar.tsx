'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from '../i18n/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import Image from 'next/image';

interface Props {
  lang: string;
  user: any;
}

export default function Navbar({ lang, user }: Props) {
  const t = useTranslations(lang as any);
  const pathname = usePathname();
  const [activeSection, setActiveSection] = useState<string | null>(null);

  useEffect(() => {
    const observerOptions = {
      root: null,
      rootMargin: '-20% 0px -70% 0px',
      threshold: 0
    };

    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          setActiveSection(entry.target.id);
        }
      });
    }, observerOptions);

    document.querySelectorAll('section[id], div[id]').forEach((section) => {
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  const isActive = (id: string, href: string) => {
    if (href === pathname && !href.includes('#')) return true;
    if (activeSection === id && href.includes(`#${id}`)) return true;
    return false;
  };

  const navLinkClass = (id: string, href: string) => {
    const active = isActive(id, href);
    return `nav-link text-stone-600 hover:text-stone-900 px-3 py-2 text-sm font-medium transition-colors border-b-2 ${
      active ? 'text-stone-900 border-stone-800 font-bold' : 'border-transparent'
    }`;
  };

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-stone-200 border-b">
      <nav className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          <div className="flex-shrink-0 flex items-center">
            <Link href={`/${lang}`} className="flex items-center">
              <span className="text-2xl font-bold text-stone-900 tracking-tight uppercase">Vila Hedvika</span>
            </Link>
          </div>
          <div className="hidden sm:ml-6 sm:flex sm:space-x-8 nav-links">
            <Link href={`/${lang}`} className={navLinkClass('home', `/${lang}`)}>{t('nav.home')}</Link>
            <Link href={`/${lang}#about`} className={navLinkClass('about', `/${lang}#about`)}>{t('nav.about')}</Link>
            <Link href={`/${lang}#gallery`} className={navLinkClass('gallery', `/${lang}#gallery`)}>{t('nav.gallery')}</Link>
            <Link href={`/${lang}#booking`} className={navLinkClass('booking', `/${lang}#booking`)}>{t('nav.booking')}</Link>
            <Link href={`/${lang}/trips`} className={navLinkClass('trips', `/${lang}/trips`)}>{t('nav.trips')}</Link>
            <Link href={`/${lang}/rules`} className={navLinkClass('rules', `/${lang}/rules`)}>{t('nav.rules')}</Link>
            
            <div className="flex items-center">
              {user ? (
                <div className="flex items-center gap-2">
                  {user.role === 'admin' ? (
                    <Link href={`/${lang}/admin`} className="bg-stone-800 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-stone-700 transition-colors ml-4">{t('nav.admin')}</Link>
                  ) : (
                    <Link href={`/${lang}/account`} className="bg-stone-800 text-white px-4 py-1.5 rounded-md text-sm font-medium hover:bg-stone-700 transition-colors ml-4">{t('nav.myReservations')}</Link>
                  )}
                  <form action="/api/auth/logout" method="POST">
                    <button type="submit" className="text-stone-500 hover:text-stone-900 px-3 py-1.5 text-xs font-medium transition-colors border border-stone-200 rounded-md">
                      {t('nav.logout')}
                    </button>
                  </form>
                </div>
              ) : (
                <a href="/api/auth/login/google" className="bg-stone-100 text-stone-700 px-4 py-1.5 rounded-md text-sm font-medium hover:bg-stone-200 transition-colors ml-4">{t('nav.manageReservations')}</a>
              )}
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Link href={pathname.replace(`/${lang}`, '/cs')} className={`text-xs ${lang === 'cs' ? 'font-bold' : ''}`}>{t('nav.lang.cs')}</Link>
            <span className="text-stone-300">|</span>
            <Link href={pathname.replace(`/${lang}`, '/en')} className={`text-xs ${lang === 'en' ? 'font-bold' : ''}`}>{t('nav.lang.en')}</Link>
          </div>
        </div>
      </nav>
    </header>
  );
}
