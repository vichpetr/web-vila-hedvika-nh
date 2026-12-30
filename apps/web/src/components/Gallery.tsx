'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { getTranslations } from '@/i18n/utils';
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";

/** Photos shown on the page itself; the lightbox opens at the matching one. */
const FEATURED = [
  { key: 'pergola', id: '465810727', frame: 'lg:col-span-7', ratio: 'aspect-[3/2] lg:aspect-auto lg:h-[min(36vw,450px)]' },
  { key: 'grill', id: '465810725', frame: 'lg:col-span-5', ratio: 'aspect-[3/2] sm:aspect-[4/3] lg:aspect-auto lg:h-[min(36vw,450px)]' },
  { key: 'kitchen', id: '456361553', frame: 'lg:col-span-4', ratio: 'aspect-[4/3]' },
  { key: 'bedroom', id: '685733522', frame: 'lg:col-span-4', ratio: 'aspect-[4/3]' },
  { key: 'living', id: '685733521', frame: 'lg:col-span-4', ratio: 'aspect-[4/3]' },
] as const;

export default function Gallery({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [index, setIndex] = useState(-1);

  const photos = [
    { id: '456361517', url: '/images/456361517.jpg' },
    { id: '456361553', url: '/images/456361553.jpg' },
    { id: '456361563', url: '/images/456361563.jpg' },
    { id: '456361571', url: '/images/456361571.jpg' },
    { id: '456361615', url: '/images/456361615.jpg' },
    { id: '465810718', url: '/images/465810718.jpg' },
    { id: '465810724', url: '/images/465810724.jpg' },
    { id: '465810725', url: '/images/465810725.jpg' },
    { id: '465810727', url: '/images/465810727.jpg' },
    { id: '685733515', url: '/images/685733515.jpg' },
    { id: '685733516', url: '/images/685733516.jpg' },
    { id: '685733517', url: '/images/685733517.jpg' },
    { id: '685733518', url: '/images/685733518.jpg' },
    { id: '685733519', url: '/images/685733519.jpg' },
    { id: '685733520', url: '/images/685733520.jpg' },
    { id: '685733521', url: '/images/685733521.jpg' },
    { id: '685733522', url: '/images/685733522.jpg' },
  ];

  const slides = photos.map(photo => ({
    src: photo.url,
    title: t(`gallery.${photo.id}.title` as any),
    description: t(`gallery.${photo.id}.description` as any)
  }));

  return (
    <section aria-label={t('nav.gallery')} className="bg-white pb-14 pt-10 lg:pb-24 lg:pt-12">
      <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
        <ul className="grid gap-x-7 gap-y-10 sm:grid-cols-2 lg:grid-cols-12">
          {FEATURED.map(({ key, id, frame, ratio }) => (
            <li key={id} className={`${frame} first:sm:col-span-2 first:lg:col-span-7`}>
              <button
                type="button"
                onClick={() => setIndex(photos.findIndex(photo => photo.id === id))}
                aria-label={`${t('home.openPhoto')}: ${t(`home.photo.${key}.title`)}`}
                className={`relative block w-full overflow-hidden ${ratio}`}
              >
                <Image
                  src={`/images/${id}.jpg`}
                  alt=""
                  fill
                  className="object-cover"
                  sizes="(max-width: 640px) 100vw, 50vw"
                />
              </button>
              <h3 className="mt-4 text-xl font-bold text-stone-900">{t(`home.photo.${key}.title`)}</h3>
              <p className="mt-1.5 max-w-[56ch] leading-relaxed text-stone-500">{t(`home.photo.${key}.text`)}</p>
            </li>
          ))}
        </ul>
        <button type="button" onClick={() => setIndex(0)} className="btn btn-outline mt-10">
          {t('home.allPhotos').replace('{count}', String(photos.length))}
        </button>
      </div>

      <Lightbox
        index={index}
        open={index >= 0}
        close={() => setIndex(-1)}
        slides={slides}
        styles={{
          container: { backgroundColor: "rgba(0, 0, 0, 0.95)" },
        }}
        render={{
          slide: ({ slide }) => (
            <div className="flex flex-col items-center justify-center w-full h-full p-4 md:p-12">
              <div className="flex flex-col items-center max-w-full max-h-full">
                <img 
                  src={slide.src} 
                  alt={(slide as any).title} 
                  className="max-w-full max-h-[75vh] object-contain "
                />
                <div className="mt-6 text-center max-w-2xl">
                  <h3 className="text-white text-lg md:text-2xl font-bold tracking-tight">
                    {(slide as any).title}
                  </h3>
                  {(slide as any).description && (
                    <p className="mt-2 text-sm text-stone-200 md:text-base">
                      {(slide as any).description}
                    </p>
                  )}
                </div>
              </div>
            </div>
          ),
          // Clean interface - only photo and text
        }}
      />
    </section>
  );
}
