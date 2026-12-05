import React, { useEffect, useState } from 'react';
import { Star, X, AlertCircle, Trash2, Send, CheckCircle2 } from 'lucide-react';
import { PlatformReview, Role } from '../types';
import { reviewApi, extractErrorMessage } from '../api';
import { notifyReviewsUpdated } from '../utils/reviewUtils';
import { NavyBannerDecor } from './GeometricDecor';

const RATING_LABELS: Record<number, string> = {
  1: 'Poor',
  2: 'Fair',
  3: 'Good',
  4: 'Very Good',
  5: 'Excellent',
};

interface PlatformReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  existingReview: PlatformReview | null;
  userRole?: Role;
  onSaved: (review: PlatformReview) => void;
  onDeleted?: () => void;
}

export const PlatformReviewModal: React.FC<PlatformReviewModalProps> = ({
  isOpen,
  onClose,
  existingReview,
  userRole,
  onSaved,
  onDeleted,
}) => {
  const [rating, setRating] = useState<number>(existingReview?.rating ?? 5);
  const [hoveredRating, setHoveredRating] = useState<number | null>(null);
  const [comment, setComment] = useState<string>(existingReview?.comment ?? '');
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setRating(existingReview?.rating ?? 5);
      setHoveredRating(null);
      setComment(existingReview?.comment ?? '');
      setConfirmDelete(false);
      setError(null);
    }
  }, [isOpen, existingReview]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !submitting && !deleting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, submitting, deleting, onClose]);

  if (!isOpen) return null;

  const activeStar = hoveredRating ?? rating;
  const trimmedLength = comment.trim().length;
  const isEditing = Boolean(existingReview);

  const placeholderText =
    userRole === 'RETAILER'
      ? 'Share how WarranTrack helps your store issue digital warranties, cut claim disputes, or speed up customer service...'
      : 'Tell others how WarranTrack helps you store warranties, verify coverage with QR passes, or track claims...';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (rating < 1 || rating > 5) {
      setError('Please select a star rating between 1 and 5.');
      return;
    }
    if (trimmedLength < 3) {
      setError('Please write a brief review (at least 3 characters) before publishing.');
      return;
    }
    if (trimmedLength > 500) {
      setError('Reviews cannot exceed 500 characters.');
      return;
    }

    try {
      setSubmitting(true);
      const saved = await reviewApi.submitReview(rating, comment.trim());
      notifyReviewsUpdated();
      onSaved(saved);
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not submit your review. Please try again.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    setError(null);
    try {
      setDeleting(true);
      await reviewApi.deleteMyReview();
      notifyReviewsUpdated();
      if (onDeleted) {
        onDeleted();
      }
      onClose();
    } catch (err) {
      setError(extractErrorMessage(err, 'Could not remove your review. Please try again.'));
    } finally {
      setDeleting(false);
      setConfirmDelete(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080F1E]/75 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="platform-review-modal-title"
      onClick={() => {
        if (!submitting && !deleting) onClose();
      }}
    >
      <div
        className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-[#E0CFAF] dark:border-[#263C6E] shadow-2xl max-w-lg w-full overflow-hidden animate-reveal"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Navy Banner Header */}
        <div className="relative bg-[#142344] dark:bg-[#0D1933] px-6 py-5 text-[#FAF3E3] overflow-hidden border-b border-[#243966]">
          <NavyBannerDecor />
          <div className="relative z-10 flex items-start justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-[#FFB020] text-[#142344] flex items-center justify-center shrink-0 shadow-sm">
                <Star className="w-5 h-5 fill-current" />
              </div>
              <div>
                <div className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#FFB020]">
                  Verified Community Review
                </div>
                <h3
                  id="platform-review-modal-title"
                  className="font-display text-lg sm:text-xl font-extrabold text-[#FAF3E3] leading-tight mt-0.5"
                >
                  {isEditing ? 'Update Your Review' : 'Rate & Review WarranTrack'}
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting || deleting}
              aria-label="Close review dialog"
              className="p-2 rounded-full text-[#C4CEDF] hover:text-[#FAF3E3] hover:bg-white/10 transition cursor-pointer disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} noValidate className="p-6 space-y-5">
          {error && (
            <div
              role="alert"
              className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs flex items-start gap-2.5"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Star Rating Picker */}
          <div className="bg-[#F3E5C6] dark:bg-[#16274B] rounded-2xl border border-[#DFCFAE] dark:border-[#2B4378] p-4 sm:p-5 text-center space-y-3">
            <div className="text-xs font-bold uppercase tracking-[0.12em] text-[#556585] dark:text-[#98A7C4]">
              Your Overall Rating
            </div>
            <div
              className="flex items-center justify-center gap-2"
              role="radiogroup"
              aria-label="Star rating"
              onMouseLeave={() => setHoveredRating(null)}
            >
              {[1, 2, 3, 4, 5].map((starValue) => {
                const filled = starValue <= activeStar;
                return (
                  <button
                    key={starValue}
                    type="button"
                    role="radio"
                    aria-checked={rating === starValue}
                    aria-label={`${starValue} ${starValue === 1 ? 'star' : 'stars'} — ${RATING_LABELS[starValue]}`}
                    onMouseEnter={() => setHoveredRating(starValue)}
                    onClick={() => setRating(starValue)}
                    className="p-1.5 rounded-xl transition-transform hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#FFB020] cursor-pointer"
                  >
                    <Star
                      className={`w-8 h-8 sm:w-9 sm:h-9 transition-colors ${
                        filled
                          ? 'text-[#FFB020] fill-[#FFB020] drop-shadow-xs'
                          : 'text-[#CBB893] dark:text-[#3A5388]'
                      }`}
                    />
                  </button>
                );
              })}
            </div>
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] text-xs font-extrabold text-[#142344] dark:text-[#FFB020]">
              <span>{activeStar}.0 / 5.0</span>
              <span className="text-[#7E8AA4]">·</span>
              <span>{RATING_LABELS[activeStar]}</span>
            </div>
          </div>

          {/* Review Comment */}
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="platform-review-comment"
                className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3]"
              >
                Your Review
              </label>
              <span
                className={`text-[11px] font-semibold ${
                  trimmedLength > 500
                    ? 'text-rose-600 dark:text-rose-400'
                    : trimmedLength >= 3
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-[#556585] dark:text-[#98A7C4]'
                }`}
              >
                {comment.length} / 500
              </span>
            </div>
            <textarea
              id="platform-review-comment"
              rows={4}
              maxLength={500}
              value={comment}
              onChange={(e) => {
                setComment(e.target.value);
                if (error) setError(null);
              }}
              placeholder={placeholderText}
              className="w-full px-4 py-3 rounded-2xl border border-[#D6C39E] dark:border-[#2E467A] text-sm leading-relaxed resize-none"
            />
            <p className="text-[11px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#B87300] dark:text-[#FFB020] shrink-0" />
              <span>Published on the WarranTrack landing page under your verified account name.</span>
            </p>
          </div>

          {/* Actions */}
          <div className="pt-2 border-t border-[#E5D6B8] dark:border-[#243966] flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3">
            <div>
              {isEditing && !confirmDelete && (
                <button
                  type="button"
                  onClick={() => setConfirmDelete(true)}
                  disabled={submitting || deleting}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-full text-xs font-bold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Delete review</span>
                </button>
              )}
              {isEditing && confirmDelete && (
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDelete}
                    disabled={deleting}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white transition cursor-pointer disabled:opacity-50"
                  >
                    {deleting ? (
                      <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5" />
                    )}
                    <span>Confirm remove</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    disabled={deleting}
                    className="px-2.5 py-2 rounded-full text-xs font-semibold text-[#556585] dark:text-[#98A7C4] hover:text-[#142344] dark:hover:text-[#FAF3E3] cursor-pointer"
                  >
                    Keep
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                disabled={submitting || deleting}
                className="px-4 py-2.5 rounded-full text-xs font-bold text-[#36486B] dark:text-[#C4CEDF] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || deleting}
                className="px-5 py-2.5 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-extrabold text-xs shadow-xs transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {submitting ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-[#142344]/30 border-t-[#142344] rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Send className="w-3.5 h-3.5" />
                    <span>{isEditing ? 'Save Changes' : 'Publish Review'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
