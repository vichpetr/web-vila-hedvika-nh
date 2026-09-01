import { REVIEWS_API_URL } from '@/lib/images';

/**
 * Shared client-side fetch of the reviews payload.
 *
 * The homepage mounts two consumers (HeroReviewBadge and Reviews) that both need the
 * same document. They mount together, so two independent `fetch` calls race past the
 * browser cache and hit the worker twice per visit. Memoising the promise makes it one
 * request per page load; the worker's Cache-Control keeps repeat visits off the network.
 */
let inFlight: Promise<unknown> | null = null;

export function fetchReviews<T>(): Promise<T> {
  if (!REVIEWS_API_URL) return Promise.reject(new Error('reviews API not configured'));
  if (!inFlight) {
    inFlight = fetch(REVIEWS_API_URL)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .catch((e) => {
        // Don't memoise a failure — a later consumer (or remount) should be able to retry.
        inFlight = null;
        throw e;
      });
  }
  return inFlight as Promise<T>;
}
