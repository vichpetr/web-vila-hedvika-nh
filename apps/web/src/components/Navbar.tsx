'use client';

import React, { useEffect, useState } from 'react';
import { useTranslations } from '../i18n/utils';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, X, Globe, LogOut, ShieldCheck, User } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  lang: string;
  user: any;
}

export default function Navbar({ lang, user }: Props) {
  const t = useTranslations(lang as any);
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

    document.querySelectorAll('section[id], div[id]').forEach((section) => {
      observer.observe(section);
    });

    return () => observer.disconnect();
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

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

  const mobileNavLinkClass = (id: string, href: string) => {
    const active = isActive(id, href);
    return `block px-4 py-3 text-base font-medium rounded-xl transition-all ${
      active ? 'bg-stone-900 text-white shadow-md' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
    }`;
  };

  return (
    <header className="sticky top-0 z-50 bg-white/80 backdrop-blur-md border-stone-200 border-b">
      <nav className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-20 items-center">
          {/* Logo */}
          <div className="flex-shrink-0 flex items-center">
            <Link href={`/${lang}`} className="flex items-center">
              <span className="text-xl md:text-2xl font-bold text-stone-900 tracking-tight uppercase">Vila Hedvika</span>
            </Link>
          </div>

          {/* Desktop Navigation */}
          <div className="hidden lg:flex lg:items-center lg:space-x-4">
            <Link href={`/${lang}`} className={navLinkClass('home', `/${lang}`)}>{t('nav.home')}</Link>
            <Link href={`/${lang}#about`} className={navLinkClass('about', `/${lang}#about`)}>{t('nav.about')}</Link>
            <Link href={`/${lang}#gallery`} className={navLinkClass('gallery', `/${lang}#gallery`)}>{t('nav.gallery')}</Link>
            <Link href={`/${lang}#booking`} className={navLinkClass('booking', `/${lang}#booking`)}>{t('nav.booking')}</Link>
            <Link href={`/${lang}/trips`} className={navLinkClass('trips', `/${lang}/trips`)}>{t('nav.trips')}</Link>
            <Link href={`/${lang}/rules`} className={navLinkClass('rules', `/${lang}/rules`)}>{t('nav.rules')}</Link>
            
            <div className="flex items-center h-8 border-l border-stone-200 ml-4 pl-4 gap-2">
              <Link href={pathname.replace(`/${lang}`, '/cs')} className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${lang === 'cs' ? 'bg-stone-900 text-white' : 'text-stone-400 hover:text-stone-900'}`}>{t('nav.lang.cs')}</Link>
              <Link href={pathname.replace(`/${lang}`, '/en')} className={`text-[10px] font-bold px-2 py-1 rounded transition-colors ${lang === 'en' ? 'bg-stone-900 text-white' : 'text-stone-400 hover:text-stone-900'}`}>{t('nav.lang.en')}</Link>
            </div>

            <div className="flex items-center ml-4">
              {user ? (
                <div className="flex items-center gap-3">
                  {user.role === 'admin' ? (
                    <Link href={`/${lang}/admin`} className="bg-stone-900 text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-stone-800 transition-all shadow-sm">{t('nav.admin')}</Link>
                  ) : (
                    <Link href={`/${lang}/account`} className="bg-stone-900 text-white px-5 py-2 rounded-full text-sm font-bold hover:bg-stone-800 transition-all shadow-sm">{t('nav.myReservations')}</Link>
                  )}
                  <form action="/api/auth/logout" method="POST">
                    <button type="submit" className="flex items-center gap-2 text-stone-500 hover:text-stone-900 px-3 py-1.5 text-xs font-medium transition-colors border border-stone-200 rounded-md group">
                      <LogOut className="h-3.5 w-3.5 text-stone-400 group-hover:text-red-500 transition-colors" />
                      {t('nav.logout')}
                    </button>
                  </form>
                </div>
              ) : (
                <a href="/api/auth/login/google" className="bg-stone-100 text-stone-700 px-5 py-2 rounded-full text-sm font-bold hover:bg-stone-200 transition-all">{t('nav.manageReservations')}</a>
              )}
            </div>
          </div>

          {/* Mobile Actions (Visible next to Menu) */}
          <div className="lg:hidden flex items-center gap-2 md:gap-4">
            <div className="flex items-center gap-1 bg-stone-100 p-1 rounded-lg">
              <Link href={pathname.replace(`/${lang}`, '/cs')} className={`text-[10px] font-bold px-2 py-1 rounded ${lang === 'cs' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-400'}`}>CZ</Link>
              <Link href={pathname.replace(`/${lang}`, '/en')} className={`text-[10px] font-bold px-2 py-1 rounded ${lang === 'en' ? 'bg-white shadow-sm text-stone-900' : 'text-stone-400'}`}>EN</Link>
            </div>

            {user ? (
              <Link 
                href={user.role === 'admin' ? `/${lang}/admin` : `/${lang}/account`} 
                className="bg-stone-900 text-white p-2 rounded-xl shadow-sm hover:bg-stone-800 transition-all"
                title={user.role === 'admin' ? t('nav.admin') : t('nav.myReservations')}
              >
                {user.role === 'admin' ? <ShieldCheck className="h-6 w-6" /> : <User className="h-6 w-6" />}
              </Link>
            ) : (
              <a href="/api/auth/login/google" className="bg-stone-100 text-stone-700 p-2 rounded-xl hover:bg-stone-200 transition-all" title={t('nav.manageReservations')}>
                <User className="h-6 w-6" />
              </a>
            )}

            <button 
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="p-2 rounded-xl bg-stone-50 border border-stone-200 text-stone-600 hover:text-stone-900 transition-colors"
            >
              {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
            </button>
          </div>
        </div>
      </nav>

      {/* Mobile Navigation Overlay */}
      <AnimatePresence>
        {isMobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="lg:hidden bg-white border-b border-stone-200 overflow-hidden shadow-2xl"
          >
            <div className="px-4 pt-2 pb-8 space-y-2">
              <Link href={`/${lang}`} className={mobileNavLinkClass('home', `/${lang}`)} onClick={() => setIsMobileMenuOpen(false)}>{t('nav.home')}</Link>
              <Link href={`/${lang}#about`} className={mobileNavLinkClass('about', `/${lang}#about`)} onClick={() => setIsMobileMenuOpen(false)}>{t('nav.about')}</Link>
              <Link href={`/${lang}#gallery`} className={mobileNavLinkClass('gallery', `/${lang}#gallery`)} onClick={() => setIsMobileMenuOpen(false)}>{t('nav.gallery')}</Link>
              <Link href={`/${lang}#booking`} className={mobileNavLinkClass('booking', `/${lang}#booking`)} onClick={() => setIsMobileMenuOpen(false)}>{t('nav.booking')}</Link>
              <Link href={`/${lang}/trips`} className={mobileNavLinkClass('trips', `/${lang}/trips`)} onClick={() => setIsMobileMenuOpen(false)}>{t('nav.trips')}</Link>
              <Link href={`/${lang}/rules`} className={mobileNavLinkClass('rules', `/${lang}/rules`)} onClick={() => setIsMobileMenuOpen(false)}>{t('nav.rules')}</Link>
              
              {/* Additional Mobile Links */}
              <div className="pt-4 mt-4 border-t border-stone-100">
                {user && (
                  <>
                    <Link 
                      href={user.role === 'admin' ? `/${lang}/admin` : `/${lang}/account`} 
                      className={mobileNavLinkClass('admin', user.role === 'admin' ? `/${lang}/admin` : `/${lang}/account`)}
                      onClick={() => setIsMobileMenuOpen(false)}
                    >
                      {user.role === 'admin' ? t('nav.admin') : t('nav.myReservations')}
                    </Link>
                    <form action="/api/auth/logout" method="POST" className="mt-2">
                      <button type="submit" className="w-full text-left px-4 py-3 text-base font-medium text-stone-500 hover:text-red-600 transition-colors flex items-center gap-3">
                        <LogOut className="h-5 w-5" />
                        {t('nav.logout')}
                      </button>
                    </form>
                  </>
                )}
                {!user && (
                  <a href="/api/auth/login/google" className={mobileNavLinkClass('login', '/api/auth/login/google')} onClick={() => setIsMobileMenuOpen(false)}>
                    {t('nav.manageReservations')}
                  </a>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
