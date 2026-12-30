'use client';

import React, { useEffect, useState } from 'react';
import { getTranslations } from '../i18n/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, LogOut } from 'lucide-react';

interface Props {
  lang: string;
  user: any;
}

export default function Navbar({ lang, user }: Props) {
  const t = getTranslations(lang as any);
  const pathname = usePathname();
  const [activeSection, setActiveSection] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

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

    // Only the sections that have a nav item, so scroll-spy maps cleanly to the menu
    // (e.g. scrolling through Reviews keeps the previous item, no highlight gap).
    ['home', 'about', 'gallery', 'booking'].forEach((id) => {
      const el = document.getElementById(id);
      if (el) observer.observe(el);
    });

    return () => observer.disconnect();
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  const isHomePage = pathname === `/${lang}` || pathname === `/${lang}/`;

  // On the homepage highlight strictly by the section currently in view (scroll spy),
  // so exactly one item is active — "home" until the first section scrolls into view.
  // On other routes highlight the matching page link.
  const isActive = (id: string, href: string) => {
    if (isHomePage) {
      return (activeSection || 'home') === id;
    }
    return href === pathname;
  };

  // The administration has its own shell with its own navigation.
  if (pathname.startsWith(`/${lang}/admin`)) return null;

  const links = [
    { id: 'about', href: `/${lang}#about`, label: t('nav.about') },
    { id: 'gallery', href: `/${lang}#gallery`, label: t('nav.gallery') },
    { id: 'trips', href: `/${lang}/trips`, label: t('nav.trips') },
    { id: 'rules', href: `/${lang}/rules`, label: t('nav.rules') },
  ];
  const otherLang = lang === 'cs' ? 'en' : 'cs';
  const otherLangHref = pathname.replace(`/${lang}`, `/${otherLang}`);
  const accountHref = user?.role === 'admin' ? `/${lang}/admin` : `/${lang}/account`;
  const accountLabel = user?.role === 'admin' ? t('nav.admin') : t('nav.myReservations');
  const closeMenu = () => setIsMobileMenuOpen(false);

  return (
    <header className="sticky top-0 z-50 border-b border-stone-200 bg-white">
      <nav aria-label={t('nav.primary')} className="mx-auto max-w-[1240px] px-4 sm:px-6 lg:px-8">
        <div className="flex h-16 items-center justify-between gap-6 lg:h-[88px]">
          <Link href={`/${lang}`} className="shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.svg" alt="Vila Hedvika" width={718} height={272} className="h-12 w-auto lg:h-[68px]" />
          </Link>

          <div className="nav-links hidden items-center gap-1 lg:flex">
            {links.map(({ id, href, label }) => (
              <Link
                key={id}
                href={href}
                aria-current={isActive(id, href) ? 'true' : undefined}
                className={`inline-flex min-h-11 items-center px-3 font-medium underline-offset-8 hover:underline ${
                  isActive(id, href) ? 'text-brand underline decoration-2' : 'text-stone-900'
                }`}
              >
                {label}
              </Link>
            ))}
            <Link href={otherLangHref} lang={otherLang} className="inline-flex min-h-11 items-center px-3 font-medium text-stone-900 underline-offset-8 hover:underline">
              {t('nav.otherLanguage')}
            </Link>
            {user && (
              <>
                <Link href={accountHref} className="btn btn-outline ml-2">{accountLabel}</Link>
                <form action="/api/auth/logout" method="POST">
                  <button type="submit" aria-label={t('nav.logout')} title={t('nav.logout')} className="flex h-11 w-11 items-center justify-center rounded-md text-stone-500 hover:bg-stone-100 hover:text-brand">
                    <LogOut aria-hidden="true" className="h-5 w-5" />
                  </button>
                </form>
              </>
            )}
            <Link href={`/${lang}#booking`} className="btn btn-primary ml-2">{t('nav.selectDates')}</Link>
          </div>

          <button
            type="button"
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
            aria-label={isMobileMenuOpen ? t('nav.closeMenu') : t('nav.openMenu')}
            aria-expanded={isMobileMenuOpen}
            aria-controls="mobile-menu"
            className="-mr-2 flex h-12 w-12 items-center justify-center rounded-md text-stone-900 hover:bg-stone-100 lg:hidden"
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>
        </div>
      </nav>

      {isMobileMenuOpen && (
        <div id="mobile-menu" className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-b border-stone-200 bg-white px-4 pb-6 lg:hidden">
          {[...links, { id: 'lang', href: otherLangHref, label: t('nav.otherLanguage') }].map(({ id, href, label }) => (
            <Link key={id} href={href} onClick={closeMenu} className="flex min-h-14 items-center border-b border-stone-200 text-lg font-medium text-stone-900">
              {label}
            </Link>
          ))}
          {user ? (
            <>
              <Link href={accountHref} onClick={closeMenu} className="flex min-h-14 items-center border-b border-stone-200 text-lg font-medium text-stone-900">{accountLabel}</Link>
              <form action="/api/auth/logout" method="POST">
                <button type="submit" className="flex min-h-14 w-full items-center gap-2 text-lg text-stone-500">
                  <LogOut aria-hidden="true" className="h-5 w-5" />
                  {t('nav.logout')}
                </button>
              </form>
            </>
          ) : (
            <a href="/api/auth/login/google" className="flex min-h-14 items-center text-lg font-medium text-stone-900">{t('nav.manageReservations')}</a>
          )}
          <Link href={`/${lang}#booking`} onClick={closeMenu} className="btn btn-primary mt-4 min-h-14 w-full text-lg">{t('nav.selectDates')}</Link>
        </div>
      )}
    </header>
  );
}
