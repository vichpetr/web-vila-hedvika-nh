'use client';

import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import { REVIEWS_API_URL } from '@/lib/images';

/**
 * Compact rating badge for the hero. Shows the aggregate score and links to the
 * reviews section. Client-fetched and hidden until there is a rating, so it never
 * flashes an empty badge before reviews are configured.
 */
export default function HeroReviewBadge({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [data, setData] = useState<{
    rating: number;
    count: number;
    writeReviewUrl: string | null;
    mapyReviewUrl: string | null;
  } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let cancelled = false;
    (async () => {
      try {
        if (!REVIEWS_API_URL) return;
        const res = await fetch(REVIEWS_API_URL);
        if (!res.ok) return;
        const d = (await res.json()) as {
          rating?: number;
          count?: number;
          writeReviewUrl?: string | null;
          mapyReviewUrl?: string | null;
        };
        if (cancelled) return;
        if (typeof d.rating === 'number' && (d.count ?? 0) > 0) {
          setData({
            rating: d.rating,
            count: d.count as number,
            writeReviewUrl: d.writeReviewUrl ?? null,
            mapyReviewUrl: d.mapyReviewUrl ?? null,
          });
        }
      } catch {
        // stay hidden
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  if (!mounted || !data) return null;

  const scrollToReviews = (e: React.MouseEvent) => {
    const target = document.getElementById('reviews');
    if (target) {
      e.preventDefault();
      target.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="mt-10 flex flex-col items-center gap-3">
      <a
        href="#reviews"
        onClick={scrollToReviews}
        aria-label={t('reviews.badgeAria')}
        className="inline-flex items-center gap-3 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 px-5 py-2.5 hover:bg-white/20 transition-colors"
      >
        <span className="flex items-center gap-0.5 text-amber-400">
          {[...Array(5)].map((_, i) => (
            <Star
              key={i}
              className={`w-4 h-4 ${i < Math.round(data.rating) ? 'fill-current' : 'text-white/25'}`}
            />
          ))}
        </span>
        <span className="font-bold text-white">{data.rating.toFixed(1)}</span>
        <span className="text-sm text-stone-200">
          {data.count} {t('reviews.ratings')}
        </span>
      </a>

      {(data.writeReviewUrl || data.mapyReviewUrl) && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-[11px] font-semibold uppercase tracking-[0.2em]">
          <span className="text-stone-400">{t('reviews.rateUs')}</span>
          {data.writeReviewUrl && (
            <a
              href={data.writeReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-300 hover:text-amber-400 transition-colors"
            >
              Google
            </a>
          )}
          {data.mapyReviewUrl && (
            <a
              href={data.mapyReviewUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="text-stone-300 hover:text-amber-400 transition-colors"
            >
              Mapy.cz
            </a>
          )}
        </div>
      )}
    </div>
  );
}
