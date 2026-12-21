import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  PenLine,
  Star,
  Trash2,
  SlidersHorizontal,
} from 'lucide-react';
import { reviewApi } from '../../api';
import { PlatformReview, PlatformReviewSummary } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { getAccessibleImageUrl } from '../../utils/imageUrl';
import {
  REVIEWS_UPDATED_EVENT,
  notifyReviewsUpdated,
  removeReviewFromSummary,
  upsertReviewInSummary,
} from '../../utils/reviewUtils';
import { NavyBannerDecor } from '../../components/GeometricDecor';
import { PlatformReviewModal } from '../../components/PlatformReviewModal';
import { Skeleton } from '../../components/Skeleton';

type SortOption = 'HIGHEST_RATED' | 'MOST_RECENT';

const ReviewerBadge: React.FC<{ name: string; avatarUrl?: string }> = ({ name, avatarUrl }) => {
  const [imgFailed, setImgFailed] = useState(false);
  const resolvedUrl = avatarUrl ? getAccessibleImageUrl(avatarUrl) : '';

  if (resolvedUrl && !imgFailed) {
    return (
      <img
        src={resolvedUrl}
        alt={name}
        onError={() => setImgFailed(true)}
        className="w-9 h-9 rounded-xl object-cover border border-[#DFCFAE] dark:border-[#2B4378] shrink-0"
      />
    );
  }

  return (
    <div className="w-9 h-9 rounded-xl bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] flex items-center justify-center shrink-0">
      <Award className="w-4 h-4" />
    </div>
  );
};

export const PublicReviews: React.FC = () => {
  const { user } = useAuth();
  const [summary, setSummary] = useState<PlatformReviewSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [myReview, setMyReview] = useState<PlatformReview | null>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [selectedStar, setSelectedStar] = useState<number | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('HIGHEST_RATED');
  const [removingId, setRemovingId] = useState<string | null>(null);

  const loadReviews = useCallback(
    async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const data = await reviewApi.getPublicReviews();
        const reviewsList = Array.isArray(data?.reviews) ? data.reviews : [];
        setSummary({
          averageRating: data?.averageRating ?? 0,
          totalReviews: data?.totalReviews ?? reviewsList.length,
          ratingBreakdown: data?.ratingBreakdown ?? {},
          reviews: reviewsList,
        });
        if (user) {
          const own = reviewsList.find((r) => r.userId === user.id) ?? null;
          setMyReview(own);
        } else {
          setMyReview(null);
        }
      } catch {
        if (!silent) {
          setSummary({ averageRating: 0, totalReviews: 0, ratingBreakdown: {}, reviews: [] });
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [user]
  );

  useEffect(() => {
    void loadReviews(false);
  }, [loadReviews]);

  useEffect(() => {
    const handleRefresh = () => {
      void loadReviews(true);
    };
    window.addEventListener(REVIEWS_UPDATED_EVENT, handleRefresh);
    window.addEventListener('focus', handleRefresh);
    return () => {
      window.removeEventListener(REVIEWS_UPDATED_EVENT, handleRefresh);
      window.removeEventListener('focus', handleRefresh);
    };
  }, [loadReviews]);

  const showToast = (msg: string) => {
    setFeedback(msg);
    setTimeout(() => setFeedback(null), 4500);
  };

  const handleAdminDelete = async (reviewId: string) => {
    try {
      setRemovingId(reviewId);
      await reviewApi.deleteReviewAsAdmin(reviewId);
      setSummary((prev) => removeReviewFromSummary(prev, (r) => r.id === reviewId));
      notifyReviewsUpdated();
      void loadReviews(true);
      showToast('Review removed by administrator.');
    } catch {
      showToast('Could not remove review. Please try again.');
    } finally {
      setRemovingId(null);
    }
  };

  const filteredReviews = useMemo(() => {
    const list = [...(summary?.reviews ?? [])];
    const filtered = selectedStar ? list.filter((r) => r.rating === selectedStar) : list;

    return filtered.sort((a, b) => {
      const timeA = new Date(a.updatedAt || a.createdAt).getTime();
      const timeB = new Date(b.updatedAt || b.createdAt).getTime();
      if (sortBy === 'HIGHEST_RATED') {
        if (b.rating !== a.rating) return b.rating - a.rating;
        return timeB - timeA;
      }
      return timeB - timeA;
    });
  }, [summary, selectedStar, sortBy]);

  const totalReviews = summary?.totalReviews ?? 0;
  const averageRating = summary?.averageRating ?? 0;
  const breakdown = summary?.ratingBreakdown ?? {};

  return (
    <div className="space-y-8 animate-reveal">
      {/* Top Back Navigation */}
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/#reviews"
          className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-[#36486B] dark:text-[#C4CEDF] hover:text-[#142344] dark:hover:text-[#FFB020] transition"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to Home</span>
        </Link>
      </div>

      {/* Deep Navy Overview Banner */}
      <section className="relative bg-[#142344] dark:bg-[#101D38] text-[#FAF3E3] rounded-[2rem] border border-[#243966] dark:border-[#263C6E] p-6 sm:p-10 shadow-lg overflow-hidden">
        <NavyBannerDecor />
        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Summary Copy */}
          <div className="lg:col-span-7 space-y-4">
            <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FFB020]">
              <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
              <span>Verified Community Reviews</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-extrabold tracking-tight text-[#FAF3E3]">
              What Buyers &amp; Merchants Say About WarranTrack
            </h1>
            <p className="text-sm text-[#C4CEDF] max-w-xl leading-relaxed">
              Every rating is submitted by a verified WarranTrack customer or partner retailer.
              Browse real feedback or share your own experience.
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-3.5">
              {user ? (
                <button
                  type="button"
                  onClick={() => setModalOpen(true)}
                  className="min-h-[42px] px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-extrabold text-xs sm:text-sm rounded-full shadow-sm hover:-translate-y-0.5 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <PenLine className="w-4 h-4" />
                  <span>{myReview ? 'Edit Your Review' : 'Write a Review'}</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="min-h-[42px] px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-extrabold text-xs sm:text-sm rounded-full shadow-sm hover:-translate-y-0.5 transition-all inline-flex items-center gap-2"
                >
                  <Star className="w-4 h-4 fill-current" />
                  <span>Sign in to Rate &amp; Review</span>
                </Link>
              )}
            </div>
          </div>

          {/* Right Rating Breakdown Card */}
          <div className="lg:col-span-5 bg-[#1B2F5B]/80 dark:bg-[#16274B]/90 rounded-2xl border border-[#2C4375] p-5 space-y-4">
            {loading ? (
              <div className="space-y-3">
                <Skeleton onNavy className="w-28 h-8 rounded" />
                {[5, 4, 3, 2, 1].map((s) => (
                  <Skeleton key={s} onNavy className="w-full h-3 rounded" />
                ))}
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 pb-3 border-b border-[#2C4375]">
                  <div>
                    <div className="font-display text-3xl font-extrabold text-[#FAF3E3]">
                      {totalReviews > 0 ? averageRating.toFixed(1) : '—'}
                      <span className="text-sm font-semibold text-[#98A7C4] ml-1">/ 5.0</span>
                    </div>
                    <div className="text-xs text-[#C4CEDF] mt-0.5">
                      Based on {totalReviews} verified {totalReviews === 1 ? 'review' : 'reviews'}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-[#FFB020]" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          star <= Math.round(averageRating) ? 'fill-current' : 'text-[#3A5388]'
                        }`}
                      />
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  {[5, 4, 3, 2, 1].map((star) => {
                    const count = Number(breakdown[String(star)] ?? 0);
                    const pct = totalReviews > 0 ? Math.round((count / totalReviews) * 100) : 0;
                    const active = selectedStar === star;
                    return (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setSelectedStar(active ? null : star)}
                        className={`w-full flex items-center gap-2.5 text-xs rounded-lg px-1.5 py-1 transition cursor-pointer ${
                          active ? 'bg-[#FFB020]/20 ring-1 ring-[#FFB020]' : 'hover:bg-white/5'
                        }`}
                      >
                        <span className="w-9 text-left font-bold text-[#FAF3E3] inline-flex items-center gap-1 shrink-0">
                          {star}
                          <Star className="w-3 h-3 text-[#FFB020] fill-current" />
                        </span>
                        <div className="flex-1 h-2 rounded-full bg-[#0E1A33] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-[#FFB020] transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                        <span className="w-8 text-right font-semibold text-[#C4CEDF] shrink-0">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>
      </section>

      {feedback && (
        <div
          role="status"
          className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{feedback}</span>
        </div>
      )}

      {/* Filter & Sort Controls */}
      <section className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-[#E0CFAF] dark:border-[#263C6E] p-5 sm:p-8 space-y-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E5D6B8] dark:border-[#243966]">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setSelectedStar(null)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                selectedStar === null
                  ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344]'
                  : 'bg-[#F3E5C6] dark:bg-[#16274B] text-[#36486B] dark:text-[#C4CEDF] hover:bg-[#EAD9B5] dark:hover:bg-[#1E3361]'
              }`}
            >
              All ({totalReviews})
            </button>
            {[5, 4, 3, 2, 1].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setSelectedStar(selectedStar === star ? null : star)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition inline-flex items-center gap-1 cursor-pointer ${
                  selectedStar === star
                    ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344]'
                    : 'bg-[#F3E5C6] dark:bg-[#16274B] text-[#36486B] dark:text-[#C4CEDF] hover:bg-[#EAD9B5] dark:hover:bg-[#1E3361]'
                }`}
              >
                <span>{star}</span>
                <Star className="w-3 h-3 text-[#FFB020] fill-current" />
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center">
            <SlidersHorizontal className="w-3.5 h-3.5 text-[#556585] dark:text-[#98A7C4]" />
            <label htmlFor="reviews-sort" className="sr-only">
              Sort reviews
            </label>
            <select
              id="reviews-sort"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortOption)}
              className="px-3.5 py-1.5 rounded-full text-xs font-bold border border-[#D6C39E] dark:border-[#2B4378]"
            >
              <option value="HIGHEST_RATED">Highest Rated</option>
              <option value="MOST_RECENT">Most Recent</option>
            </select>
          </div>
        </div>

        {/* Reviews Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="bg-[#F3E5C6] dark:bg-[#16274B] p-6 rounded-2xl border border-[#DFCFAE] dark:border-[#2B4378] space-y-4"
              >
                <Skeleton className="w-24 h-4 rounded" />
                <div className="space-y-2">
                  <Skeleton className="w-full h-3.5 rounded" />
                  <Skeleton className="w-full h-3.5 rounded" />
                  <Skeleton className="w-2/3 h-3.5 rounded" />
                </div>
                <div className="pt-3 border-t border-[#DFCFAE] dark:border-[#243966] flex items-center justify-between">
                  <div className="space-y-1.5">
                    <Skeleton className="w-24 h-3.5 rounded" />
                    <Skeleton className="w-28 h-3 rounded" />
                  </div>
                  <Skeleton className="w-9 h-9 rounded-xl" />
                </div>
              </div>
            ))}
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="py-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#F3E5C6] dark:bg-[#16274B] border border-[#DFCFAE] dark:border-[#2B4378] mx-auto flex items-center justify-center text-[#B87300] dark:text-[#FFB020]">
              <Star className="w-6 h-6" />
            </div>
            <h3 className="font-display text-lg font-extrabold text-[#142344] dark:text-[#FAF3E3]">
              {selectedStar ? `No ${selectedStar}-star reviews yet` : 'No community reviews yet'}
            </h3>
            <p className="text-xs sm:text-sm text-[#556585] dark:text-[#98A7C4] max-w-md mx-auto">
              {selectedStar
                ? 'Try clearing the star filter to view all published reviews.'
                : 'Be the first member to rate your experience on WarranTrack.'}
            </p>
            {selectedStar && (
              <button
                type="button"
                onClick={() => setSelectedStar(null)}
                className="px-4 py-2 rounded-full text-xs font-bold bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] cursor-pointer"
              >
                Show all reviews
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredReviews.map((review) => {
              const isOwn = user?.id === review.userId;
              return (
                <div
                  key={review.id}
                  className={`bg-[#F3E5C6] dark:bg-[#16274B] p-6 rounded-2xl border ${
                    isOwn
                      ? 'border-[#FFB020] dark:border-[#FFB020]/70 ring-1 ring-[#FFB020]/30'
                      : 'border-[#DFCFAE] dark:border-[#2B4378]'
                  } space-y-4 flex flex-col justify-between`}
                >
                  <div className="space-y-3.5">
                    <div className="flex items-center justify-between gap-2">
                      <div
                        className="flex items-center gap-1 text-[#FFB020]"
                        aria-label={`Rated ${review.rating} out of 5 stars`}
                      >
                        {[1, 2, 3, 4, 5].map((star) => (
                          <Star
                            key={star}
                            className={`w-4 h-4 ${
                              star <= review.rating
                                ? 'fill-current'
                                : 'text-[#CBB893] dark:text-[#3A5388]'
                            }`}
                          />
                        ))}
                        <span className="ml-1 text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                          {review.rating}.0
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        {isOwn && (
                          <button
                            type="button"
                            onClick={() => setModalOpen(true)}
                            className="px-2.5 py-0.5 rounded-full bg-[#FFB020]/20 text-[#945D00] dark:text-[#FFB020] text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#FFB020]/30 transition cursor-pointer"
                          >
                            Your Review · Edit
                          </button>
                        )}
                        {user?.role === 'ADMIN' && !isOwn && (
                          <button
                            type="button"
                            onClick={() => handleAdminDelete(review.id)}
                            disabled={removingId === review.id}
                            title="Remove review"
                            aria-label={`Remove review by ${review.authorName}`}
                            className="p-1.5 rounded-lg text-[#556585] dark:text-[#98A7C4] hover:text-rose-600 dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer disabled:opacity-50"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-[#142344] dark:text-[#FAF3E3] leading-relaxed font-medium break-words">
                      &ldquo;{review.comment}&rdquo;
                    </p>
                  </div>

                  <div className="pt-3 border-t border-[#DFCFAE] dark:border-[#243966] flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3] truncate">
                        {review.authorName}
                      </div>
                      <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] truncate">
                        {review.authorRoleLabel} ·{' '}
                        {new Date(review.updatedAt || review.createdAt).toLocaleDateString(
                          undefined,
                          { month: 'short', year: 'numeric' }
                        )}
                      </div>
                    </div>
                    <ReviewerBadge
                      name={review.authorName}
                      avatarUrl={review.authorProfilePictureUrl}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {user && (
        <PlatformReviewModal
          isOpen={modalOpen}
          onClose={() => setModalOpen(false)}
          existingReview={myReview}
          userRole={user.role}
          onSaved={(saved) => {
            const wasEditing = Boolean(myReview);
            setMyReview(saved);
            setSummary((prev) => upsertReviewInSummary(prev, saved));
            void loadReviews(true);
            showToast(
              wasEditing
                ? 'Your community review has been updated.'
                : 'Thank you! Your rating and review are now live.'
            );
          }}
          onDeleted={() => {
            setMyReview(null);
            setSummary((prev) => removeReviewFromSummary(prev, (r) => r.userId === user.id));
            void loadReviews(true);
            showToast('Your review has been removed.');
          }}
        />
      )}
    </div>
  );
};
