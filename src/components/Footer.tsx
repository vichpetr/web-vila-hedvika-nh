'use client';

import React from 'react';
import { useTranslations } from '@/i18n/utils';

export default function Footer({ lang }: { lang: string }) {
  const t = useTranslations(lang as any);
  
  return (
    <footer className="bg-stone-900 text-stone-400 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        <div className="mb-6">
          <a href="mailto:info@vila-hedvika.net" className="text-stone-300 hover:text-white transition-colors">
            info@vila-hedvika.net
          </a>
        </div>
        <p className="text-sm">
          &copy; {new Date().getFullYear()} Vila Hedvika, Nové Hrady. {t('hero.subtitle')}
        </p>
      </div>
    </footer>
  );
}
