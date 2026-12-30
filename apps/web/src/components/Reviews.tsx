'use client';

import { useState, useEffect } from 'react';
import { Star } from 'lucide-react';
import { getTranslations } from '@/i18n/utils';
import ExpandableText from './ExpandableText';
import staticReviews from '@/data/reviews.json';
import { fetchReviews } from '@/lib/reviews';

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
  writeReviewUrl?: string | null;
  mapyReviewUrl?: string | null;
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

function Stars({ rating, className = 'text-brand' }: { rating: number; className?: string }) {
  return (
    <div className={`flex items-center gap-0.5 ${className}`}>
      {[...Array(5)].map((_, i) => {
        const fill = Math.max(0, Math.min(1, rating - i));
        if (fill >= 1) return <Star key={i} className="w-4 h-4 fill-current" />;
        if (fill > 0) {
          return (
            <div key={i} className="relative w-4 h-4">
              <Star className="absolute inset-0 w-4 h-4 text-stone-300" />
              <div className="absolute inset-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <Star className="w-4 h-4 fill-current" />
              </div>
            </div>
          );
        }
        return <Star key={i} className="w-4 h-4 text-stone-300" />;
      })}
    </div>
  );
}

export default function Reviews({ lang }: { lang: string }) {
  const t = getTranslations(lang as any);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [sources, setSources] = useState<{ google: SourceSummary | null; firmy: SourceSummary | null }>({
    google: null,
    firmy: null,
  });
  const [status, setStatus] = useState<'loading' | 'live' | 'fallback'>('loading');
  const [writeUrls, setWriteUrls] = useState<{ google: string | null; mapy: string | null }>({ google: null, mapy: null });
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
        setWriteUrls({ google: data.writeReviewUrl ?? null, mapy: data.mapyReviewUrl ?? null });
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
  if (status !== 'loading' && reviews.length === 0 && summaryBadges.length === 0) return null;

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
      <section className="scroll-mt-20 bg-stone-50 py-14 lg:py-20">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-stone-900 lg:text-[2.75rem]">{t('reviews.title')}</h2>

          {summaryBadges.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
              {summaryBadges.map(({ key, data }) => {
                const content = (
                  <>
                    <Stars rating={data.rating as number} />
                    <strong className="font-bold text-stone-900">{(data.rating as number).toLocaleString(t('common.locale'), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
                    <span className="text-stone-600">
                      {data.count} {t('reviews.ratingsOn')} {SOURCE_LABEL[key]}
                    </span>
                  </>
                );
                return (
                  <li key={key}>
                    {data.sourceUrl ? (
                      <a href={data.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 underline decoration-stone-300 underline-offset-4 hover:decoration-brand">
                        {content}
                      </a>
                    ) : (
                      <span className="inline-flex min-h-11 items-center gap-2">{content}</span>
                    )}
                  </li>
                );
              })}
            </ul>
          )}

          {status === 'loading' ? (
            <div className="mt-10 h-56 animate-pulse rounded-xl bg-stone-100" />
          ) : (
            <>
              {visible.length > 0 && (
                <ul className="mt-10 grid gap-x-12 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
                  {visible.map((review) => (
                    <li key={review.id} className="flex flex-col border-t-2 border-brand pt-5">
                      <Stars rating={review.rating} />
                      <div className="mt-4 grow">
                        {review.text.trim().length > 0 ? (
                          <ExpandableText
                            text={review.text}
                            clampLines={8}
                            className="text-lg leading-relaxed text-stone-900"
                            buttonClassName="min-h-11 text-brand underline underline-offset-4"
                            moreLabel={t('reviews.showMore')}
                            lessLabel={t('reviews.showLess')}
                          />
                        ) : (
                          <p className="text-stone-500">{t('reviews.ratingOnly')}</p>
                        )}
                      </div>
                      <p className="mt-5 font-semibold text-stone-900">{review.author}</p>
                      <p className="mt-0.5 text-stone-500">
                        {formatDate(review.date)},{' '}
                        {(() => {
                          // Cross-posted review → name both platforms.
                          const label = review.alsoOn
                            ? `${SOURCE_LABEL[review.source]} + ${SOURCE_LABEL[review.alsoOn]}`
                            : SOURCE_LABEL[review.source];
                          return review.sourceUrl ? (
                            <a href={review.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-brand">{label}</a>
                          ) : label;
                        })()}
                      </p>
                    </li>
                  ))}
                </ul>
              )}

              <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3">
                {sorted.length > 3 && (
                  <button type="button" onClick={() => setShowAll((v) => !v)} className="btn btn-outline">
                    {showAll ? t('reviews.showFewer') : t('reviews.showMoreReviews')}
                  </button>
                )}
                {(writeUrls.google || writeUrls.mapy) && (
                  <p className="text-stone-600">
                    {t('reviews.rateUs')}:{' '}
                    {writeUrls.google && <a href={writeUrls.google} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-1 font-semibold text-brand underline underline-offset-4">Google</a>}{' '}
                    {writeUrls.mapy && <a href={writeUrls.mapy} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center px-1 font-semibold text-brand underline underline-offset-4">Mapy.cz</a>}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      </section>
    </div>
  );
}
