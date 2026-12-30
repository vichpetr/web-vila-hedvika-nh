'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import { HERO_SRC, HERO_SIZES, HERO_SRCSET } from '@/lib/images';

const INTERVAL_MS = 6000;

/** Photos after the first one are not repeated in the featured set of Gallery.tsx. */
const MORE_PHOTOS = ['465810724', '456361563', '685733517', '685733518'];

export default function HeroSlideshow({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [held, setHeld] = useState(false);
  // The other photos wait for the page load so they never compete with the first one (LCP).
  const [loadRest, setLoadRest] = useState(false);
  const images = useRef<(HTMLImageElement | null)[]>([]);
  const touchX = useRef<number | null>(null);

  const alts = [t('hero.photoAlt'), ...MORE_PHOTOS.map(id => t(`gallery.${id}.title` as any))];
  const count = alts.length;

  useEffect(() => {
    const start = () => {
      setLoadRest(true);
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) setPlaying(true);
    };
    if (document.readyState === 'complete') {
      start();
      return;
    }
    window.addEventListener('load', start);
    return () => window.removeEventListener('load', start);
  }, []);

  useEffect(() => {
    if (!playing || held) return;
    const timer = setInterval(() => {
      const next = (index + 1) % count;
      if (images.current[next]?.complete) setIndex(next);
    }, INTERVAL_MS);
    return () => clearInterval(timer);
  }, [playing, held, index, count]);

  const show = (i: number) => {
    setLoadRest(true);
    setPlaying(false);
    setIndex((i + count) % count);
  };

  const photoClass = (i: number) =>
    `absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none ${i === index ? 'opacity-100' : 'opacity-0'}`;

  return (
    <div
      role="region"
      aria-roledescription={t('hero.slideshow.role')}
      aria-label={t('hero.slideshow.label')}
      onMouseEnter={() => setHeld(true)}
      onMouseLeave={() => setHeld(false)}
      onTouchStart={e => { touchX.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        const moved = touchX.current == null ? 0 : e.changedTouches[0].clientX - touchX.current;
        touchX.current = null;
        if (Math.abs(moved) > 40) show(index + (moved < 0 ? 1 : -1));
      }}
    >
      {/* The photo gives way on low windows: 29rem is the rest of the first screen (navbar, frame, season, facts). */}
      <div className="relative aspect-[5/4] w-full overflow-hidden bg-surface-deep lg:aspect-[4/3] lg:max-h-[max(13rem,calc(92svh-29rem))]">
        {/* next/image under images.unoptimized emits no srcset, so a plain img carries the WebP variants. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={el => { images.current[0] = el; }}
          src={HERO_SRC}
          srcSet={HERO_SRCSET}
          sizes={HERO_SIZES}
          alt={alts[0]}
          aria-hidden={index !== 0}
          fetchPriority="high"
          decoding="async"
          className={photoClass(0)}
        />
        {loadRest && MORE_PHOTOS.map((id, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={id}
            ref={el => { images.current[i + 1] = el; }}
            src={`/images/${id}.jpg`}
            alt={alts[i + 1]}
            aria-hidden={index !== i + 1}
            decoding="async"
            className={photoClass(i + 1)}
          />
        ))}
      </div>

      {/* Sits in the white surround, over its bottom border, so nothing covers the photo. */}
      <div className="-mb-3 flex items-center justify-center text-brand sm:-mb-4">
        {alts.map((alt, i) => (
          <button
            key={alt}
            type="button"
            onClick={() => show(i)}
            aria-label={t('hero.slideshow.show').replace('{n}', String(i + 1)).replace('{title}', alt)}
            aria-current={i === index}
            className="group flex h-11 w-7 items-center justify-center focus-visible:outline-brand!"
          >
            <span className={`h-2.5 w-2.5 rounded-full border border-brand ${i === index ? 'bg-brand' : 'group-hover:bg-brand/30'}`} />
          </button>
        ))}
        <button
          type="button"
          onClick={() => setPlaying(p => !p)}
          aria-label={t(playing ? 'hero.slideshow.pause' : 'hero.slideshow.play')}
          className="flex h-11 w-11 items-center justify-center focus-visible:outline-brand!"
        >
          {playing ? <Pause aria-hidden="true" className="h-5 w-5" /> : <Play aria-hidden="true" className="h-5 w-5" />}
        </button>
      </div>
    </div>
  );
}
