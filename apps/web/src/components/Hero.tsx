import React from 'react';
import Link from 'next/link';
import { getTranslations } from '@/i18n/utils';
import HeroReviewBadge from './HeroReviewBadge';
import HeroSlideshow from './HeroSlideshow';
import SeasonNote from './SeasonNote';

interface Props {
  lang: string;
  nightlyPrice: number | null;
  season: { start: string; end: string };
  phone: string;
}

export default function Hero({ lang, nightlyPrice, season, phone }: Props) {
  const t = getTranslations(lang as any);

  return (
    <section className="on-surface w-full bg-surface text-on-surface lg:flex lg:items-center">
      <div className="mx-auto grid w-full max-w-[1240px] items-center gap-8 px-5 pb-10 pt-8 sm:px-6 lg:grid-cols-[5fr_6fr] lg:gap-x-14 lg:gap-y-7 lg:px-8 lg:py-[clamp(1.25rem,4svh,4rem)]">
        <div className="order-2 lg:order-1 lg:row-span-2">
          {/* The subtitle lives inside the H1 so the heading itself carries the location
              ("…Nových Hradech u Litomyšle") — geo-anchors the brand against the same-named
              villa in Rožnov, without changing the visual hierarchy. */}
          <h1 className="text-[2.75rem] font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">
            {t('hero.title')}
            <span className="mt-4 block text-xl font-normal leading-snug tracking-normal text-surface-text sm:text-2xl lg:text-[1.75rem]">
              {t('hero.subtitle')}
            </span>
          </h1>
          <p className="mt-6 max-w-[42ch] text-lg leading-relaxed text-surface-text">{t('hero.text')}</p>
          {/* Phones get the same offer in the bar pinned to the bottom (BookingBar). */}
          <div className="mt-8 hidden flex-wrap items-center gap-x-6 gap-y-4 lg:flex">
            <Link href="#booking" className="btn btn-surface min-h-14 px-8 text-lg">
              {t('nav.selectDates')}
            </Link>
            {nightlyPrice != null && (
              <p className="text-lg">
                <strong className="font-bold">{nightlyPrice.toLocaleString(t('common.locale'))} {t('common.currency')}</strong>{' '}
                <span className="text-surface-text">{t('hero.perNight')}</span>
              </p>
            )}
          </div>
          <HeroReviewBadge lang={lang} />
        </div>

        {/* White surround with a keystone and a sill, borrowed from the windows of the house. */}
        <div className="order-1 px-3.5 pt-3.5 lg:order-2 lg:self-end">
          <div className="relative border-[12px] border-white bg-white sm:border-[16px]">
            <span
              aria-hidden="true"
              className="absolute -top-[30px] left-1/2 h-[30px] w-[58px] -translate-x-1/2 bg-white [clip-path:polygon(0_0,100%_0,82%_100%,18%_100%)]"
            />
            <HeroSlideshow lang={lang} />
          </div>
          <div aria-hidden="true" className="-mx-3.5 h-[18px] bg-white" />
        </div>

        <div className="order-3 lg:self-start">
          <SeasonNote lang={lang} season={season} phone={phone} />
        </div>
      </div>
    </section>
  );
}
