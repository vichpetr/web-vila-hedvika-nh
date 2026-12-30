'use client';

import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import { fetchReviews } from '@/lib/reviews';

/**
 * Compact rating badge for the hero. Shows the aggregate score and links to the
 * reviews section. Client-fetched and hidden until there is a rating, so it never
 * flashes an empty badge before reviews are configured.
 */
export default function HeroReviewBadge({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [data, setData] = useState<{ rating: number; count: number } | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let cancelled = false;
    (async () => {
      try {
        const d = await fetchReviews<{ rating?: number; count?: number }>();
        if (cancelled) return;
        if (typeof d.rating === 'number' && (d.count ?? 0) > 0) {
          setData({ rating: d.rating, count: d.count as number });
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
    <a
      href="#reviews"
      onClick={scrollToReviews}
      className="mt-6 inline-flex min-h-11 items-center gap-2 text-on-surface underline decoration-surface-line underline-offset-4 hover:decoration-on-surface"
    >
      <Star aria-hidden="true" className="h-5 w-5 fill-current" />
      <span>
        <strong className="font-bold">{data.rating.toLocaleString(t('common.locale'), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
        {' '}({data.count} {t('reviews.ratings')})
      </span>
    </a>
  );
}
