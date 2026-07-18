'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { getTranslations } from '@/i18n/utils';
import { Menu, X, ChevronDown } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface Props {
  email: string;
  lang: 'cs' | 'en';
}

export default function AdminDashboardHeader({ email, lang }: Props) {
  const t = getTranslations(lang);
  const pathname = usePathname();
  const [isMenuOpen, setIsMenuOpen] = useState(false);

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

  const currentTab = tabs.find(tab => tab.href === pathname) || tabs[0];

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-8">
      <div className="flex flex-row justify-between items-center gap-4 mb-8">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl md:text-3xl font-bold text-stone-900">{t('admin.title')}</h1>
          
          {/* Mobile Menu Trigger */}
          <div className="lg:hidden relative">
            <button 
              onClick={() => setIsMenuOpen(!isMenuOpen)}
              className="flex items-center gap-2 bg-stone-200/50 hover:bg-stone-200 px-3 py-1.5 rounded-lg transition-colors text-sm font-bold text-stone-800"
            >
              {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              <span className="max-w-[120px] truncate">{currentTab.label}</span>
              <ChevronDown className={`h-3 w-3 transition-transform ${isMenuOpen ? 'rotate-180' : ''}`} />
            </button>

            <AnimatePresence>
              {isMenuOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setIsMenuOpen(false)}></div>
                  <motion.div 
                    initial={{ opacity: 0, y: 10, scale: 0.95 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 10, scale: 0.95 }}
                    className="absolute left-0 mt-2 w-64 bg-white rounded-2xl shadow-2xl border border-stone-200 z-50 py-2 overflow-hidden"
                  >
                    {tabs.map((tab) => {
                      const isActive = pathname === tab.href;
                      return (
                        <Link 
                          key={tab.href}
                          href={tab.href}
                          onClick={() => setIsMenuOpen(false)}
                          className={`block px-4 py-3 text-sm font-medium transition-colors ${
                            isActive 
                              ? 'bg-stone-900 text-white font-bold' 
                              : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'
                          }`}
                        >
                          {tab.label}
                        </Link>
                      );
                    })}
                  </motion.div>
                </>
              )}
            </AnimatePresence>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-4">
          <span className="text-xs md:text-sm text-stone-600">{t('admin.loggedInAs')}: <strong>{email}</strong></span>
        </div>
      </div>

      {/* Desktop Tabs (Hidden on mobile) */}
      <div className="hidden lg:flex space-x-1 bg-stone-200/50 p-1 rounded-xl mb-8 w-full overflow-x-auto no-scrollbar">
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
