import React from 'react';
import Link from 'next/link';
import { getTranslations } from '@/i18n/utils';
import { HERO_SRC, HERO_SIZES, HERO_SRCSET } from '@/lib/images';
import HeroReviewBadge from './HeroReviewBadge';

export default function Hero({ lang, nightlyPrice }: { lang: string; nightlyPrice: number | null }) {
  const t = getTranslations(lang as any);

  return (
    <section className="on-navy bg-navy text-white">
      <div className="mx-auto grid max-w-[1240px] items-center gap-8 px-5 pb-10 pt-8 sm:px-6 lg:grid-cols-[5fr_6fr] lg:gap-14 lg:px-8 lg:py-20">
        <div className="order-2 lg:order-1">
          {/* The subtitle lives inside the H1 so the heading itself carries the location
              ("…Nových Hradech u Litomyšle") — geo-anchors the brand against the same-named
              villa in Rožnov, without changing the visual hierarchy. */}
          <h1 className="text-[2.75rem] font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            {t('hero.title')}
            <span className="mt-4 block text-xl font-normal leading-snug tracking-normal text-navy-text sm:text-2xl lg:text-[1.75rem]">
              {t('hero.subtitle')}
            </span>
          </h1>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-navy-text">{t('hero.text')}</p>
          {/* Phones get the same offer in the bar pinned to the bottom (BookingBar). */}
          <div className="mt-8 hidden flex-wrap items-center gap-x-6 gap-y-4 lg:flex">
            <Link href="#booking" className="btn btn-light min-h-14 px-8 text-lg">
              {t('nav.selectDates')}
            </Link>
            {nightlyPrice != null && (
              <p className="text-lg">
                <strong className="font-bold">{nightlyPrice.toLocaleString(t('common.locale'))} {t('common.currency')}</strong>{' '}
                <span className="text-navy-text">{t('hero.perNight')}</span>
              </p>
            )}
          </div>
          <HeroReviewBadge lang={lang} />
        </div>

        {/* White surround with a keystone and a sill, borrowed from the windows of the house. */}
        <div className="order-1 px-3.5 pt-3.5 lg:order-2">
          <div className="relative border-[12px] border-white bg-white sm:border-[16px]">
            <span
              aria-hidden="true"
              className="absolute -top-[30px] left-1/2 h-[30px] w-[58px] -translate-x-1/2 bg-white [clip-path:polygon(0_0,100%_0,82%_100%,18%_100%)]"
            />
            {/* next/image under images.unoptimized emits no srcset, so a plain img carries the WebP variants. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={HERO_SRC}
              srcSet={HERO_SRCSET}
              sizes={HERO_SIZES}
              alt={t('hero.photoAlt')}
              fetchPriority="high"
              decoding="async"
              className="block aspect-[5/4] w-full object-cover lg:aspect-[4/3]"
            />
          </div>
          <div aria-hidden="true" className="-mx-3.5 h-[18px] bg-white" />
        </div>
      </div>
    </section>
  );
}
