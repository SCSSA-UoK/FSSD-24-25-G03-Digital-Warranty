import { PlatformReview, PlatformReviewSummary } from '../types';

export const REVIEWS_UPDATED_EVENT = 'warrantrack:reviews-updated';

export const notifyReviewsUpdated = () => {
  window.dispatchEvent(new Event(REVIEWS_UPDATED_EVENT));
};

export const buildReviewSummary = (reviews: PlatformReview[]): PlatformReviewSummary => {
  const breakdown: Record<string, number> = {
    '5': 0,
    '4': 0,
    '3': 0,
    '2': 0,
    '1': 0,
  };

  let sum = 0;
  for (const review of reviews) {
    const clamped = Math.max(1, Math.min(5, Math.round(review.rating)));
    sum += clamped;
    breakdown[String(clamped)] = (breakdown[String(clamped)] ?? 0) + 1;
  }

  const totalReviews = reviews.length;
  const averageRating = totalReviews > 0 ? Math.round((sum / totalReviews) * 10) / 10 : 0;

  return {
    averageRating,
    totalReviews,
    ratingBreakdown: breakdown,
    reviews,
  };
};

export const upsertReviewInSummary = (
  current: PlatformReviewSummary | null,
  saved: PlatformReview
): PlatformReviewSummary => {
  const existing = Array.isArray(current?.reviews) ? current.reviews : [];
  const filtered = existing.filter((r) => r.id !== saved.id && r.userId !== saved.userId);
  return buildReviewSummary([saved, ...filtered]);
};

export const removeReviewFromSummary = (
  current: PlatformReviewSummary | null,
  predicate: (review: PlatformReview) => boolean
): PlatformReviewSummary => {
  const existing = Array.isArray(current?.reviews) ? current.reviews : [];
  return buildReviewSummary(existing.filter((r) => !predicate(r)));
};
