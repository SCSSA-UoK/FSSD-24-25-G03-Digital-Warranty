import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, PenLine, CheckCircle2, ArrowUpRight } from 'lucide-react';
import { reviewApi } from '../api';
import { PlatformReview } from '../types';
import { useAuth } from '../context/AuthContext';
import { REVIEWS_UPDATED_EVENT } from '../utils/reviewUtils';
import { PlatformReviewModal } from './PlatformReviewModal';
import { Skeleton } from './Skeleton';

export const PlatformReviewCard: React.FC = () => {
  const { user } = useAuth();
  const [myReview, setMyReview] = useState<PlatformReview | null>(null);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const loadReview = async (silent = false) => {
      try {
        if (!silent) setLoading(true);
        const data = await reviewApi.getMyReview();
        if (active) setMyReview(data ?? null);
      } catch {
        // Keep card usable even if fetch fails transiently
      } finally {
        if (active && !silent) setLoading(false);
      }
    };
    void loadReview(false);

    const handleUpdated = () => {
      void loadReview(true);
    };
    window.addEventListener(REVIEWS_UPDATED_EVENT, handleUpdated);
    return () => {
      active = false;
      window.removeEventListener(REVIEWS_UPDATED_EVENT, handleUpdated);
    };
  }, []);

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  return (
    <section className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <div className="p-2.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#B87300] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2C4375] shrink-0">
            <Star className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
              Your WarranTrack Review &amp; Rating
            </h3>
            <p className="text-xs text-[#556585] dark:text-[#98A7C4] mt-0.5 max-w-xl leading-relaxed">
              Share your experience with the WarranTrack community. Published reviews appear in the
              Verified Community section on the home page.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0 self-start sm:self-center">
          <Link
            to="/reviews"
            className="inline-flex items-center gap-1 px-3.5 py-2 rounded-full text-xs font-bold text-[#36486B] dark:text-[#C4CEDF] bg-[#EFE2C8] dark:bg-[#1B2C52] hover:bg-[#E5D4B3] dark:hover:bg-[#233968] transition"
          >
            <span>View all</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => setModalOpen(true)}
            disabled={loading}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-extrabold bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] shadow-xs transition cursor-pointer disabled:opacity-50"
          >
            <PenLine className="w-3.5 h-3.5" />
            <span>{myReview ? 'Edit Review' : 'Write a Review'}</span>
          </button>
        </div>
      </div>

      {toast && (
        <div
          role="status"
          className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2"
        >
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{toast}</span>
        </div>
      )}

      {loading ? (
        <div className="p-4 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966] space-y-2.5">
          <Skeleton className="w-28 h-4 rounded" />
          <Skeleton className="w-full h-3.5 rounded" />
          <Skeleton className="w-2/3 h-3.5 rounded" />
        </div>
      ) : myReview ? (
        <div className="p-4 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/70 border border-[#DFCFAE] dark:border-[#2B4378] space-y-2.5">
          <div className="flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-1 text-[#FFB020]" aria-label={`Rated ${myReview.rating} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((star) => (
                <Star
                  key={star}
                  className={`w-4 h-4 ${star <= myReview.rating ? 'fill-current' : 'text-[#CBB893] dark:text-[#3A5388]'}`}
                />
              ))}
              <span className="ml-1.5 text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                {myReview.rating}.0 / 5.0
              </span>
            </div>
            <span className="text-[11px] font-semibold text-[#556585] dark:text-[#98A7C4]">
              Updated {new Date(myReview.updatedAt || myReview.createdAt).toLocaleDateString()}
            </span>
          </div>
          <p className="text-sm text-[#142344] dark:text-[#FAF3E3] leading-relaxed font-medium">
            &ldquo;{myReview.comment}&rdquo;
          </p>
        </div>
      ) : (
        <div className="p-4 rounded-2xl bg-[#F3E5C6]/65 dark:bg-[#142344]/60 border border-dashed border-[#D6C39E] dark:border-[#2C4375] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <p className="text-xs text-[#556585] dark:text-[#98A7C4] leading-relaxed">
            You haven&rsquo;t rated WarranTrack yet. Leave a quick star rating and review to help
            fellow buyers and merchants discover trusted digital warranty protection.
          </p>
          <div className="flex items-center gap-0.5 text-[#CBB893] dark:text-[#3A5388] shrink-0" aria-hidden="true">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} className="w-4 h-4" />
            ))}
          </div>
        </div>
      )}

      <PlatformReviewModal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        existingReview={myReview}
        userRole={user?.role}
        onSaved={(saved) => {
          setMyReview(saved);
          showToast(myReview ? 'Your review has been updated.' : 'Thank you! Your review is now live.');
        }}
        onDeleted={() => {
          setMyReview(null);
          showToast('Your review has been removed.');
        }}
      />
    </section>
  );
};
