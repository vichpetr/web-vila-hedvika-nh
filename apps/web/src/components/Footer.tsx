'use client';

import React from 'react';
import { getTranslations } from '@/i18n/utils';
import { FORMATTED_ADDRESS, NAP } from '@/lib/business';

export default function Footer({ lang, phone }: { lang: string; phone?: string }) {
  const t = getTranslations(lang as any);
  const contactPhone = phone || NAP.phone;

  return (
    <footer className="bg-stone-900 text-stone-400 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
        {/* Visible NAP: Google pairs the site with the Business Profile on an exact
            match, so this must stay identical to the JSON-LD address. */}
        <address className="mb-6 not-italic space-y-1">
          <p className="text-stone-300">{FORMATTED_ADDRESS}</p>
          <p>
            <a href={`mailto:${NAP.email}`} className="text-stone-300 hover:text-white transition-colors">
              {NAP.email}
            </a>
          </p>
          <p>
            <a href={`tel:${contactPhone.replace(/\s/g, '')}`} className="text-stone-300 hover:text-white transition-colors">
              {contactPhone}
            </a>
          </p>
        </address>
        <p className="mb-6 flex justify-center gap-6">
          {NAP.socialProfiles.map((profile) => (
            <a key={profile.name} href={profile.url} target="_blank" rel="noopener noreferrer" className="py-1 text-stone-300 hover:text-white transition-colors">
              {profile.name}
            </a>
          ))}
        </p>
        <p className="text-sm">
          &copy; {new Date().getFullYear()} {NAP.name}, {NAP.addressLocality}. {t('hero.subtitle')}
        </p>
      </div>
    </footer>
  );
}
