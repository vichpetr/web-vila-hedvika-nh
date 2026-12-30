'use client';

import React from 'react';
import { getTranslations } from '@/i18n/utils';
import Link from 'next/link';
import { HERO_SRC, HERO_SIZES, HERO_SRCSET } from '@/lib/images';
import HeroReviewBadge from './HeroReviewBadge';

export default function Hero({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);

  return (
    <section className="relative h-[calc(100svh-4rem)] flex items-center justify-center overflow-hidden">
      <div className="absolute inset-0 z-0">
        {/* next/image under images.unoptimized emits no srcset, so a plain img carries the WebP variants. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={HERO_SRC}
          srcSet={HERO_SRCSET}
          sizes={HERO_SIZES}
          alt="Vila Hedvika"
          fetchPriority="high"
          decoding="async"
          className="absolute inset-0 h-full w-full object-cover brightness-50"
        />
      </div>
      <div className="relative z-10 text-center text-white px-4 max-w-4xl">
        {/* The subtitle lives inside the H1 so the heading itself carries the location
            ("…Nových Hradech u Litomyšle") — geo-anchors the brand against the same-named
            villa in Rožnov, without changing the visual hierarchy. */}
        <h1 className="text-5xl md:text-7xl font-bold mb-4 tracking-tight animate-fade-in">
          {t('hero.title')}
          <span className="block text-xl md:text-2xl mt-4 font-light italic text-stone-200">
            {t('hero.subtitle')}
          </span>
        </h1>
        <p className="text-lg md:text-xl mb-12 font-medium text-stone-300">
          {t('hero.hook')}
        </p>
        <div className="flex flex-col sm:flex-row gap-4 justify-center">
          <Link href="#booking" className="bg-white text-stone-900 px-8 py-3 rounded-full text-lg font-semibold hover:bg-stone-200 transition-all shadow-xl">
            {t('nav.booking')}
          </Link>
        </div>

        <HeroReviewBadge lang={lang} />
      </div>

      {/* Scroll Down Indicator */}
      <Link href="#about" className="absolute bottom-10 left-1/2 -translate-x-1/2 z-10 text-white flex flex-col items-center gap-2 animate-bounce opacity-80 hover:opacity-100 transition-opacity">
        <span className="text-[10px] uppercase tracking-[0.2em] font-medium">{t('hero.scrollDown')}</span>
        <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 14l-7 7m0 0l-7-7m7 7V3" />
        </svg>
      </Link>
    </section>
  );
}
