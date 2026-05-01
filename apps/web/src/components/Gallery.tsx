'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { useTranslations } from '@/i18n/utils';
import Lightbox from "yet-another-react-lightbox";
import "yet-another-react-lightbox/styles.css";

export default function Gallery({ lang }: { lang: string }) {
  const t = useTranslations(lang as any);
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
    title: t(`gallery.${photo.id}` as any),
    description: photo.id === '465810718' || photo.id === '685733520' ? t('gallery.childEquipment') : undefined
  }));

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-4xl font-bold text-stone-900 mb-12 text-center tracking-tight">{t('nav.gallery')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {photos.map((photo, idx) => (
            <div 
              key={idx} 
              className="aspect-[4/3] overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-all group relative cursor-pointer"
              onClick={() => setIndex(idx)}
            >
              <Image 
                src={photo.url} 
                alt={t(`gallery.${photo.id}` as any)} 
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
              />
              <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                <p className="text-white text-sm font-medium line-clamp-2">{t(`gallery.${photo.id}` as any)}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      <Lightbox
        index={index}
        open={index >= 0}
        close={() => setIndex(-1)}
        slides={slides}
        styles={{
          container: { backgroundColor: "rgba(0, 0, 0, 0.92)" },
        }}
        render={{
          slide: ({ slide }) => (
            <div className="flex flex-col items-center justify-center h-full w-full p-4 md:p-8">
              <div className="relative flex-1 flex items-center justify-center w-full max-h-[calc(100%-80px)]">
                <img 
                  src={slide.src} 
                  alt={(slide as any).title} 
                  className="max-w-full max-h-full object-contain shadow-2xl rounded-sm"
                />
              </div>
              <div className="mt-4 text-center">
                <h3 className="text-white text-lg md:text-xl font-bold tracking-tight">
                  {(slide as any).title}
                </h3>
                {(slide as any).description && (
                  <p className="text-stone-400 text-xs md:text-sm mt-1 italic">
                    {(slide as any).description}
                  </p>
                )}
              </div>
            </div>
          ),
          // Hide default header/footer since we render text in slide
          header: () => null,
          footer: () => null,
        }}
      />
    </section>
  );
}
