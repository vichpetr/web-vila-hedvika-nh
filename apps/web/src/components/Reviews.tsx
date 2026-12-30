'use client';

import { useState, useEffect } from 'react';
import { Star, ChevronDown, ChevronUp, ExternalLink } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import ExpandableText from './ExpandableText';
import staticReviews from '@/data/reviews.json';
import { fetchReviews } from '@/lib/reviews';
import { BOOKING_COM_URL } from '@/lib/business';
import type { BookingComRating } from '@/lib/settings';

type ReviewSource = 'google' | 'firmy';

interface Review {
  id: string;
  source: ReviewSource;
  author: string;
  rating: number;
  text: string;
  date: string;
  sourceUrl?: string;
  alsoOn?: ReviewSource;
}

interface SourceSummary {
  rating: number | null;
  count: number;
  sourceUrl?: string | null;
}

interface ReviewsApiResponse {
  reviews?: unknown[];
  sources?: {
    google?: SourceSummary;
    firmy?: SourceSummary;
  };
}

const SOURCE_LABEL: Record<ReviewSource, string> = {
  google: 'Google',
  firmy: 'Mapy.cz',
};

function normalizeReview(r: unknown): Review | null {
  if (!r || typeof r !== 'object') return null;
  const o = r as Record<string, unknown>;
  if (typeof o.author !== 'string' || typeof o.text !== 'string' || typeof o.date !== 'string') return null;
  const ratingNum = Number(o.rating);
  if (!Number.isFinite(ratingNum)) return null;
  const source: ReviewSource = o.source === 'google' ? 'google' : 'firmy';
  return {
    id: typeof o.id === 'string' ? o.id : `${source}-${o.date}-${o.author}`,
    source,
    author: o.author,
    text: o.text,
    date: o.date,
    rating: ratingNum,
    sourceUrl: typeof o.sourceUrl === 'string' ? o.sourceUrl : undefined,
    alsoOn: o.alsoOn === 'google' || o.alsoOn === 'firmy' ? o.alsoOn : undefined,
  };
}

function Stars({ rating, className = 'text-amber-400' }: { rating: number; className?: string }) {
  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      {[...Array(5)].map((_, i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        if (fill >= 1) return <Star key={i} className="w-4 h-4 fill-current" />;
        if (fill > 0) {
          return (
            <div key={i} className="relative w-4 h-4">
              <Star className="absolute inset-0 w-4 h-4 text-white/15" />
              <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="w-4 h-4 fill-current" />
              </div>
            </div>
          );
        }
        return <Star key={i} className="w-4 h-4 text-white/15" />;
      })}
    </div>
  );
}

export default function Reviews({ lang, bookingCom }: { lang: string; bookingCom: BookingComRating | null }) {
  const t = getTranslations(lang as any);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [sources, setSources] = useState<{ google: SourceSummary | null; firmy: SourceSummary | null }>({
    google: null,
    firmy: null,
  });
  const [status, setStatus] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [showAll, setShowAll] = useState(false);
  // Reviews are client-fetched, so the server has no data. Render nothing until mount
  // to keep an empty skeleton out of the initial HTML when reviews aren't configured yet.
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    let cancelled = false;

    const fallback = (staticReviews as unknown[])
      .map(normalizeReview)
      .filter((r): r is Review => r !== null);

    (async () => {
      try {
        const data = await fetchReviews<ReviewsApiResponse>();
        const list = Array.isArray(data.reviews) ? data.reviews : [];
        const mapped = list.map(normalizeReview).filter((r): r is Review => r !== null);
        const nextSources = {
          google: (data.sources?.google?.count ?? 0) > 0 ? data.sources!.google! : null,
          firmy: (data.sources?.firmy?.count ?? 0) > 0 ? data.sources!.firmy! : null,
        };
        // Nothing to show — no reviews and no rating summary either.
        if (mapped.length === 0 && !nextSources.google && !nextSources.firmy) {
          throw new Error('no reviews');
        }
        if (cancelled) return;
        setReviews(mapped);
        setSources(nextSources);
        setStatus('live');
      } catch {
        if (cancelled) return;
        setReviews(fallback);
        setStatus('fallback');
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  const summaryBadges = (['google', 'firmy'] as const)
    .map((key) => ({ key, data: sources[key] }))
    .filter((s): s is { key: ReviewSource; data: SourceSummary } => s.data != null && typeof s.data.rating === 'number');

  // Keep the section out of SSR/pre-fetch HTML; show it only once we have something —
  // either readable review cards or at least a rating summary.
  if (!mounted) return null;
  if (status !== 'loading' && reviews.length === 0 && summaryBadges.length === 0 && !bookingCom) return null;

  const sorted = [...reviews].sort((a, b) => b.date.localeCompare(a.date));
  const visible = showAll ? sorted : sorted.slice(0, 3);

  const months = t('reviews.months').split(',');
  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length < 2) return dateStr;
    const mi = parseInt(parts[1], 10) - 1;
    return `${months[mi] ?? ''} ${parts[0]}`.trim();
  };

  return (
    <div id="reviews">
      <section className="py-16 md:py-24 bg-stone-900 text-white scroll-mt-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12 md:mb-16">
            <h2 className="text-3xl md:text-4xl font-bold tracking-tight mb-4">{t('reviews.title')}</h2>
            <p className="text-stone-400 max-w-2xl mx-auto">{t('reviews.subtitle')}</p>

            {(summaryBadges.length > 0 || bookingCom) && (
              <div className="flex flex-wrap items-center justify-center gap-4 mt-8">
                {summaryBadges.map(({ key, data }) => {
                  const content = (
                    <>
                      <Stars rating={data.rating as number} />
                      <span className="font-bold">{(data.rating as number).toFixed(1)}</span>
                      <span className="text-stone-400 text-sm">
                        {data.count} {t('reviews.ratingsOn')} {SOURCE_LABEL[key]}
                      </span>
                    </>
                  );
                  return data.sourceUrl ? (
                    <a
                      key={key}
                      href={data.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2 hover:border-amber-400/50 transition-colors"
                    >
                      {content}
                    </a>
                  ) : (
                    <div key={key} className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2">
                      {content}
                    </div>
                  );
                })}
                {bookingCom && (
                  <a
                    href={BOOKING_COM_URL}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 bg-white/5 border border-white/10 rounded-full px-4 py-2 hover:border-amber-400/50 transition-colors"
                  >
                    <span className="font-bold">
                      {bookingCom.rating.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} / 10
                    </span>
                    <span className="text-stone-400 text-sm">
                      {bookingCom.count} {t('reviews.ratingsOn')} Booking.com
                    </span>
                  </a>
                )}
              </div>
            )}
          </div>

          {status === 'loading' ? (
            <div className="grid md:grid-cols-3 gap-6">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white/5 border border-white/10 p-8 rounded-2xl h-56 animate-pulse" />
              ))}
            </div>
          ) : (
            <>
              {visible.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visible.map((review) => (
                  <div
                    key={review.id}
                    className="bg-white/5 backdrop-blur-sm p-8 rounded-2xl border border-white/10 flex flex-col relative hover:bg-white/[0.07] transition-colors"
                  >
                    <div className="flex items-center justify-between mb-6">
                      <Stars rating={review.rating} />
                      {(() => {
                        // Cross-posted review → show both platforms on one card.
                        const label = review.alsoOn
                          ? `${SOURCE_LABEL[review.source]} · ${SOURCE_LABEL[review.alsoOn]}`
                          : SOURCE_LABEL[review.source];
                        const cls = "text-[10px] font-semibold uppercase tracking-[0.2em] text-stone-400";
                        return review.sourceUrl ? (
                          <a href={review.sourceUrl} target="_blank" rel="noopener noreferrer" className={`${cls} hover:text-amber-400 transition-colors`}>
                            {label}
                          </a>
                        ) : (
                          <span className={cls}>{label}</span>
                        );
                      })()}
                    </div>
                    <div className="mb-8 flex-grow">
                      {review.text.trim().length > 0 ? (
                        <ExpandableText
                          text={review.text}
                          clampLines={8}
                          className="text-stone-200 italic leading-relaxed"
                          buttonClassName="text-[11px] text-amber-400 hover:text-white"
                          moreLabel={t('reviews.showMore')}
                          lessLabel={t('reviews.showLess')}
                        />
                      ) : (
                        <p className="text-stone-500 italic">{t('reviews.ratingOnly')}</p>
                      )}
                    </div>
                    <div className="pt-6 border-t border-white/10 mt-auto">
                      <div className="font-bold">{review.author}</div>
                      <div className="text-[10px] font-medium text-stone-400 uppercase tracking-[0.2em] mt-1">
                        {formatDate(review.date)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              )}

              {sorted.length > 3 && (
                <div className="mt-12 text-center">
                  <button
                    onClick={() => setShowAll((v) => !v)}
                    className="inline-flex items-center gap-2 border border-white/20 text-stone-200 px-8 py-3 rounded-full font-semibold hover:border-amber-400 hover:text-amber-400 transition-colors"
                  >
                    {showAll ? t('reviews.showFewer') : t('reviews.showMoreReviews')}
                    {showAll ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
