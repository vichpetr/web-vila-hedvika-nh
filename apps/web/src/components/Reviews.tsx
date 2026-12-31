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

  // The newest longer review leads; ratings without a comment come last.
  const byDate = [...reviews].sort((a, b) => b.date.localeCompare(a.date));
  const written = byDate.filter((r) => r.text.trim());
  const featured = written.find((r) => r.text.length >= 80) ?? written[0];
  const others = [...written, ...byDate.filter((r) => !r.text.trim())].filter((r) => r !== featured);
  const beside = others.slice(0, 2);
  const rest = others.slice(2);

  const months = t('reviews.months').split(',');
  const formatDate = (dateStr: string) => {
    const parts = dateStr.split('-');
    if (parts.length < 2) return dateStr;
    const mi = parseInt(parts[1], 10) - 1;
    return `${months[mi] ?? ''} ${parts[0]}`.trim();
  };

  const byline = (review: Review, muted: string) => {
    // Cross-posted review → name both platforms.
    const label = review.alsoOn
      ? `${SOURCE_LABEL[review.source]} + ${SOURCE_LABEL[review.alsoOn]}`
      : SOURCE_LABEL[review.source];
    return (
      <div className="mt-auto pt-3">
        <p className="font-semibold">{review.author}</p>
        <p className={`mt-0.5 ${muted}`}>
          {formatDate(review.date)},{' '}
          {review.sourceUrl ? (
            <a href={review.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:decoration-2">{label}</a>
          ) : label}
        </p>
      </div>
    );
  };

  const tile = (review: Review) => (
    <article key={review.id} className="flex grow flex-col rounded-xl bg-white p-5 text-stone-900 sm:px-6">
      <Stars rating={review.rating} />
      <div className="mt-2">
        {review.text.trim() ? (
          <ExpandableText
            text={review.text}
            clampLines={5}
            charThreshold={200}
            className="leading-relaxed"
            buttonClassName="min-h-11 text-brand underline underline-offset-4"
            moreLabel={t('reviews.showMore')}
            lessLabel={t('reviews.showLess')}
          />
        ) : <p className="text-stone-600">{t('reviews.ratingOnly')}</p>}
      </div>
      {byline(review, 'text-stone-600')}
    </article>
  );

  return (
    <div id="reviews">
      <section className="scroll-mt-20 bg-tint py-12 lg:py-14">
        <div className="mx-auto max-w-[1240px] px-5 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-stone-900 lg:text-4xl">{t('reviews.title')}</h2>
            {summaryBadges.length > 0 && (
              <ul className="flex flex-wrap gap-x-8 text-lg text-stone-600">
                {summaryBadges.map(({ key, data }) => {
                  const content = (
                    <>
                      <strong className="font-bold text-stone-900">{(data.rating as number).toLocaleString(t('common.locale'), { minimumFractionDigits: 1, maximumFractionDigits: 1 })}</strong>
                      {' '}{t('reviews.outOf')} {data.count} {t('reviews.ratingsOn')} {SOURCE_LABEL[key]}
                    </>
                  );
                  return (
                    <li key={key} className="flex min-h-11 items-center">
                      {data.sourceUrl ? (
                        <a href={data.sourceUrl} target="_blank" rel="noopener noreferrer" className="underline decoration-stone-300 underline-offset-4 hover:decoration-brand">{content}</a>
                      ) : <span>{content}</span>}
                    </li>
                  );
                })}
              </ul>
            )}
          </div>

          {status === 'loading' ? (
            <div className="mt-8 h-96 animate-pulse rounded-xl bg-stone-100" />
          ) : (
            <>
              <div className={`mt-6 grid gap-4 ${featured && beside.length > 0 ? 'lg:grid-cols-2' : ''}`}>
                {featured && (
                  <article className="on-surface flex flex-col rounded-xl bg-surface p-5 text-on-surface sm:px-6">
                    <Stars rating={featured.rating} className="text-surface-btn" />
                    <div className="mt-3">
                      <ExpandableText
                        text={featured.text}
                        clampLines={8}
                        charThreshold={450}
                        className="leading-relaxed"
                        buttonClassName="min-h-11 text-surface-btn underline underline-offset-4"
                        moreLabel={t('reviews.showMore')}
                        lessLabel={t('reviews.showLess')}
                      />
                    </div>
                    {byline(featured, 'text-surface-text')}
                  </article>
                )}
                {beside.length > 0 && <div className="grid gap-4 sm:grid-cols-2">{beside.map(tile)}</div>}
              </div>

              {showAll && <div className="mt-4 grid gap-4 md:grid-cols-2 lg:grid-cols-3">{rest.map(tile)}</div>}
              {(rest.length > 0 || writeUrls.google || writeUrls.mapy) && (
                <div className={`mt-4 flex flex-col items-center gap-x-8 gap-y-3 rounded-xl bg-brand px-5 py-4 text-center text-white sm:px-6 lg:flex-row lg:text-left [&_:focus-visible]:outline-white ${rest.length > 0 && (writeUrls.google || writeUrls.mapy) ? 'lg:justify-between' : 'justify-center'}`}>
                  {rest.length > 0 && (
                    <button type="button" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll} className="min-h-11 shrink-0 font-semibold underline underline-offset-4 hover:decoration-2">
                      {showAll ? t('reviews.showFewer') : t('reviews.showMoreReviews')}
                    </button>
                  )}
                  {(writeUrls.google || writeUrls.mapy) && (
                    <div className="flex w-full flex-col items-center justify-center gap-x-8 gap-y-4 md:flex-row md:text-left lg:w-auto">
                      <div>
                        <h3 className="text-xl font-semibold">{t('reviews.beenHere')}</h3>
                        <p className="mt-0.5">{t('reviews.beenHereText')}</p>
                      </div>
                      <div className="flex w-full max-w-sm gap-3 lg:w-80">
                        {writeUrls.google && <a href={writeUrls.google} target="_blank" rel="noopener noreferrer" className="btn min-h-14 flex-1 border-white bg-white text-lg text-brand hover:bg-tint">Google</a>}
                        {writeUrls.mapy && <a href={writeUrls.mapy} target="_blank" rel="noopener noreferrer" className="btn min-h-14 flex-1 border-white text-lg text-white hover:bg-brand-deep">Mapy.cz</a>}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </div>
  );
}
