'use client';

import React from 'react';
import Image from 'next/image';
import { useTranslations } from '@/i18n/utils';

export default function Gallery({ lang }: { lang: string }) {
  const t = useTranslations(lang as any);

  const photos = [
    { url: '/images/456361517.jpg', alt: 'Vila Hedvika - Exteriér' },
    { url: '/images/456361553.jpg', alt: 'Interiér 1' },
    { url: '/images/456361563.jpg', alt: 'Interiér 2' },
    { url: '/images/456361571.jpg', alt: 'Interiér 3' },
    { url: '/images/456361615.jpg', alt: 'Interiér 4' },
    { url: '/images/465810718.jpg', alt: 'Interiér 5' },
    { url: '/images/465810724.jpg', alt: 'Interiér 6' },
    { url: '/images/465810725.jpg', alt: 'Interiér 7' },
    { url: '/images/465810727.jpg', alt: 'Interiér 8' },
    { url: '/images/685733515.jpg', alt: 'Okolí 1' },
    { url: '/images/685733516.jpg', alt: 'Okolí 2' },
    { url: '/images/685733517.jpg', alt: 'Okolí 3' },
    { url: '/images/685733518.jpg', alt: 'Interiér 9' },
    { url: '/images/685733519.jpg', alt: 'Interiér 10' },
    { url: '/images/685733520.jpg', alt: 'Interiér 11' },
    { url: '/images/685733521.jpg', alt: 'Interiér 12' },
    { url: '/images/685733522.jpg', alt: 'Okolí 4' },
  ];

  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <h2 className="text-4xl font-bold text-stone-900 mb-12 text-center tracking-tight">{t('nav.gallery')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {photos.map((photo, idx) => (
            <div key={idx} className="aspect-[4/3] overflow-hidden rounded-xl shadow-sm hover:shadow-xl transition-all group relative">
              <Image 
                src={photo.url} 
                alt={photo.alt} 
                fill
                className="object-cover group-hover:scale-105 transition-transform duration-500"
                sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, (max-width: 1280px) 33vw, 25vw"
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
