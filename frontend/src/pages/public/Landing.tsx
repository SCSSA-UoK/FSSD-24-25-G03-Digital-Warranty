import React, { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import {
  ShieldCheck,
  QrCode,
  FileText,
  Store,
  ArrowRight,
  LayoutDashboard,
  Star,
  Lock,
  RefreshCw,
  Smartphone,
  Award,
  CheckCircle2,
  Clock,
  Layers,
  Check,
  PenLine,
  Trash2,
  CreditCard,
  Globe,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SITE_TRANSLATIONS } from '../../utils/siteI18n';
import { reviewApi } from '../../api';
import { PlatformReview, PlatformReviewSummary } from '../../types';
import { getAccessibleImageUrl } from '../../utils/imageUrl';
import {
  REVIEWS_UPDATED_EVENT,
  notifyReviewsUpdated,
  removeReviewFromSummary,
  upsertReviewInSummary,
} from '../../utils/reviewUtils';
import { HeroGeometricBackdrop, NavyBannerDecor } from '../../components/GeometricDecor';
import { PlatformReviewModal } from '../../components/PlatformReviewModal';
import { Skeleton } from '../../components/Skeleton';

const FEATURED_PASS = {
  product: 'Studio ANC Wireless Headphones',
  brand: 'Aldervik Audio',
  serial: 'WT-AUD-94821',
  retailer: 'Colombo Sound & Tech · Colombo 03',
  expiry: 'Nov 2028',
  coverage: '24 Months Full Replacement',
  tokenCode: 'WT-QR-8841-A9',
};

const RETAILER_PLANS = [
  {
    tier: 'STARTER',
    name: 'Starter',
    priceLabel: 'Free',
    cadence: 'Forever free to get started',
    tagline: 'Ideal for new Sri Lankan shops moving off paper warranty cards.',
    recommended: false,
    cta: 'Start Free',
    features: [
      'Up to 50 POS bills & warranties / month',
      'Up to 50 catalog products',
      'Public QR warranty verification (EN / සිං / தமிழ்)',
      '1-click WhatsApp PDF receipt sharing',
    ],
  },
  {
    tier: 'PRO',
    name: 'Pro',
    priceLabel: 'Rs 5,500',
    cadence: '/ month',
    tagline: 'Built for growing electronics, mobile & home appliance stores.',
    recommended: true,
    cta: 'Get Started with Pro',
    features: [
      'Unlimited POS bills, invoices & QR warranties',
      'Unlimited catalog products & stock tracking',
      'Automated warranty expiry reminders',
      'Full claims workflow & photo evidence storage',
      'AI Assistant & retailer analytics dashboard',
    ],
  },
  {
    tier: 'BUSINESS',
    name: 'Business',
    priceLabel: 'Rs 18,000',
    cadence: '/ month',
    tagline: 'For multi-branch chains & high-volume authorized service centers.',
    recommended: false,
    cta: 'Choose Business',
    features: [
      'Everything in Pro',
      'Priority onboarding & dedicated support',
      'Custom shop branding on receipts & QR pages',
      'Bulk data exports & audit reporting',
      'Early access to SMS packs & multi-cashier roles',
    ],
  },
];

const FALLBACK_REVIEWS = [
  {
    id: 'featured-1',
    quote:
      'No more keeping stacks of paper bills in shoeboxes. When my coffee machine failed, the technician scanned the QR code in my phone and approved the warranty in under a minute.',
    author: 'Ayesha K.',
    role: 'Verified Customer',
    stars: 5,
  },
  {
    id: 'featured-2',
    quote:
      'As an electronics retailer, our disputed warranty claims dropped by 85%. WarranTrack eliminated fraudulent claims and customer receipt loss completely.',
    author: 'Marcus Vance',
    role: 'Retail Store Owner',
    stars: 5,
  },
  {
    id: 'featured-3',
    quote:
      'The transparent claim tracking is exceptional. I could see exactly when the retailer approved my replacement without endless support emails.',
    author: 'Sarah M.',
    role: 'Verified Consumer',
    stars: 5,
  },
];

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

export const Landing: React.FC = () => {
  const { user } = useAuth();
  const { lang } = useLanguage();
  const tL = SITE_TRANSLATIONS[lang].landing;
  const location = useLocation();
  const activeSample = FEATURED_PASS;

  const [reviewSummary, setReviewSummary] = useState<PlatformReviewSummary | null>(null);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsLoadError, setReviewsLoadError] = useState(false);
  const [myReview, setMyReview] = useState<PlatformReview | null>(null);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [reviewFeedback, setReviewFeedback] = useState<string | null>(null);
  const [removingReviewId, setRemovingReviewId] = useState<string | null>(null);

  const loadReviews = useCallback(
    async (silent = false) => {
      try {
        if (!silent) {
          setReviewsLoading(true);
        }
        setReviewsLoadError(false);
        const summary = await reviewApi.getPublicReviews();
        const reviewsList = Array.isArray(summary?.reviews) ? summary.reviews : [];
        setReviewSummary({
          averageRating: summary?.averageRating ?? 0,
          totalReviews: summary?.totalReviews ?? reviewsList.length,
          ratingBreakdown: summary?.ratingBreakdown ?? {},
          reviews: reviewsList,
        });
        if (user) {
          const own = reviewsList.find((r) => r.userId === user.id) ?? null;
          setMyReview(own);
        } else {
          setMyReview(null);
        }
      } catch (err) {
        if (import.meta.env.DEV) {
          console.warn('Failed to load live platform reviews:', err);
        }
        setReviewsLoadError(true);
      } finally {
        if (!silent) {
          setReviewsLoading(false);
        }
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

  useEffect(() => {
    if (!location.hash) return;
    const targetId = location.hash.replace('#', '');
    const element = document.getElementById(targetId);
    if (element) {
      element.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [location.hash]);

  const showReviewFeedback = (message: string) => {
    setReviewFeedback(message);
    setTimeout(() => setReviewFeedback(null), 4500);
  };

  const handleAdminDeleteReview = async (reviewId: string) => {
    try {
      setRemovingReviewId(reviewId);
      await reviewApi.deleteReviewAsAdmin(reviewId);
      setReviewSummary((prev) => removeReviewFromSummary(prev, (r) => r.id === reviewId));
      notifyReviewsUpdated();
      void loadReviews(true);
      showReviewFeedback('Review removed by administrator.');
    } catch {
      showReviewFeedback('Could not remove review. Please try again.');
    } finally {
      setRemovingReviewId(null);
    }
  };

  const getDashboardRoute = () => {
    if (!user) return '/login';
    if (user.role === 'ADMIN') return '/admin';
    if (user.role === 'RETAILER') return '/retailer';
    return '/customer';
  };

  const liveReviews = reviewSummary?.reviews ?? [];
  const hasLiveReviews = liveReviews.length > 0;
  const topRatedReviews = [...liveReviews]
    .sort((a, b) => {
      if (b.rating !== a.rating) return b.rating - a.rating;
      return (
        new Date(b.updatedAt || b.createdAt).getTime() -
        new Date(a.updatedAt || a.createdAt).getTime()
      );
    })
    .slice(0, 3);

  return (
    <div className="w-full overflow-x-clip">
      {/* 1. HERO SECTION */}
      <section className="relative bg-linen-dots pt-5 sm:pt-10 lg:pt-14 pb-10 sm:pb-16 lg:pb-20 overflow-hidden">
        <HeroGeometricBackdrop />

        <div className="relative z-10 max-w-7xl xl:max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8">
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-[1.5rem] sm:rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.18)] dark:shadow-[0_24px_64px_-20px_rgba(0,0,0,0.7)] overflow-hidden animate-reveal">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 sm:gap-10 lg:gap-8 items-center p-5 sm:p-10 lg:p-14 xl:p-16">
              {/* Hero Copy Column */}
              <div className="lg:col-span-7 space-y-5 sm:space-y-6 text-left min-w-0">
                {/* Eyebrow */}
                <div className="inline-flex items-center gap-2.5 text-[11px] sm:text-xs font-extrabold uppercase tracking-[0.16em] text-[#142344] dark:text-[#FFB020]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#142344] dark:bg-[#FFB020] shrink-0" />
                  <span>{tL.heroEyebrow}</span>
                </div>

                {/* Bold Geometric Headline */}
                <h1 className="font-display text-[2rem] sm:text-5xl lg:text-[3.35rem] xl:text-[3.85rem] font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-[-0.03em] leading-[1.12] sm:leading-[1.1] break-words">
                  {tL.heroLine1}
                  <br />
                  {tL.heroLine2Prefix}{' '}
                  <span className="inline-block bg-[#FFB020] text-[#142344] px-3 sm:px-3.5 py-0.5 rounded-xl sm:rounded-2xl mt-1.5 sm:mt-0">
                    {tL.heroHighlight}
                  </span>
                </h1>

                {/* Concise Supporting Copy */}
                <p className="text-sm sm:text-lg text-[#36486B] dark:text-[#C4CEDF] max-w-xl leading-relaxed">
                  {tL.heroDescription}
                </p>

                {/* Primary CTA Row */}
                <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-3.5 sm:gap-5 pt-1">
                  {user ? (
                    <Link
                      to={getDashboardRoute()}
                      className="min-h-[44px] px-6 sm:px-7 py-3.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2.5 text-sm sm:text-base group"
                    >
                      <LayoutDashboard className="w-4 h-4 shrink-0" />
                      <span>{tL.goToDashboardCta}</span>
                      <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                    </Link>
                  ) : (
                    <>
                      <Link
                        to="/register"
                        className="min-h-[44px] px-6 sm:px-7 py-3.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full shadow-sm hover:shadow-md hover:-translate-y-0.5 transition-all inline-flex items-center justify-center gap-2.5 text-sm sm:text-base group"
                      >
                        <span>{tL.createCustomerCta}</span>
                        <ArrowRight className="w-4 h-4 shrink-0 group-hover:translate-x-1 transition-transform" />
                      </Link>
                      <Link
                        to="/register/retailer"
                        className="min-h-[44px] inline-flex items-center justify-center sm:justify-start gap-2 text-sm sm:text-base font-bold text-[#142344] dark:text-[#FAF3E3] sm:border-b-2 sm:border-[#142344] dark:sm:border-[#FFB020] sm:pb-0.5 hover:border-[#FFB020] hover:text-[#36486B] dark:hover:text-[#FFB020] transition-colors"
                      >
                        <Store className="w-4 h-4 shrink-0" />
                        <span className="border-b-2 border-[#142344] dark:border-[#FFB020] sm:border-b-0 pb-0.5 sm:pb-0">
                          {tL.registerRetailerCta}
                        </span>
                      </Link>
                    </>
                  )}
                </div>
              </div>

              {/* Hero Visual Column — Layered Warranty Pass Preview */}
              <div className="lg:col-span-5 relative flex items-center justify-center py-6 sm:py-10 lg:py-6 animate-reveal reveal-delay-1">
                {/* Circular geometric pedestal positioned behind card */}
                <div
                  className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-60 h-60 sm:w-72 sm:h-72 lg:w-80 lg:h-80 rounded-full bg-[#EADAB6] dark:bg-[#1A2E59] dark:ring-1 dark:ring-[#FFB020]/25 flex items-center justify-center"
                  aria-hidden="true"
                >
                  {/* Subtle inner ring */}
                  <div className="w-48 h-48 sm:w-60 sm:h-60 lg:w-64 lg:h-64 rounded-full border border-dashed border-[#142344]/20 dark:border-[#FAF3E3]/20" />
                </div>

                {/* Layered Warranty Pass Card in normal document flow */}
                <div className="relative z-10 w-full max-w-[340px] sm:max-w-[360px] bg-[#FAF3E3] dark:bg-[#142447] rounded-3xl border border-[#DFCFAE] dark:border-[#324D87] shadow-[0_24px_48px_-16px_rgba(20,35,68,0.28)] dark:shadow-[0_24px_56px_-14px_rgba(0,0,0,0.65)] overflow-hidden transition-all duration-300">
                  {/* Floating Amber Verified Badge */}
                  <div className="bg-[#142344] dark:bg-[#080F1E] px-4 sm:px-5 py-3.5 sm:py-4 text-[#FAF3E3] flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className="w-7 h-7 rounded-xl bg-[#FFB020] text-[#142344] flex items-center justify-center shrink-0">
                        <ShieldCheck className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#FFB020]">
                          Digital Pass
                        </div>
                        <div className="font-display text-xs font-bold text-[#FAF3E3] truncate">
                          {activeSample.brand}
                        </div>
                      </div>
                    </div>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#FFB020] text-[#142344] text-[10px] font-extrabold uppercase tracking-wider shrink-0">
                      Active
                    </span>
                  </div>

                  {/* Card Body */}
                  <div className="p-4 sm:p-5 space-y-3.5 sm:space-y-4">
                    <div>
                      <div className="font-display text-sm sm:text-base font-extrabold text-[#142344] dark:text-[#FAF3E3] leading-snug">
                        {activeSample.product}
                      </div>
                      <div className="text-xs text-[#556585] dark:text-[#98A7C4] mt-0.5">
                        Retailer: <strong className="text-[#142344] dark:text-[#FAF3E3]">{activeSample.retailer}</strong>
                      </div>
                    </div>

                    {/* QR & Metadata Split */}
                    <div className="flex items-center gap-3 sm:gap-4 p-3 rounded-2xl bg-[#F3E5C6] dark:bg-[#0C172D] border border-[#E0CFAF] dark:border-[#2B4378]">
                      {/* Crisp Geometric QR Emblem */}
                      <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-xl bg-[#FAF3E3] p-2 shrink-0 border border-[#DFCFAE] flex items-center justify-center">
                        <QrCode className="w-10 h-10 sm:w-12 sm:h-12 text-[#142344]" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="text-[10px] font-bold uppercase tracking-wider text-[#556585] dark:text-[#98A7C4]">
                          Serial Number
                        </div>
                        <div className="font-mono text-xs font-bold text-[#142344] dark:text-[#FAF3E3] truncate">
                          {activeSample.serial}
                        </div>
                        <div className="text-[11px] font-semibold text-[#142344] dark:text-[#FFB020]">
                          Valid thru {activeSample.expiry}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[11px] pt-1 border-t border-[#E6D6B8] dark:border-[#243966]">
                      <span className="font-semibold text-[#36486B] dark:text-[#C4CEDF] truncate">
                        {activeSample.coverage}
                      </span>
                      <span className="font-mono font-bold text-[#142344] dark:text-[#FFB020] shrink-0">
                        {activeSample.tokenCode}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Floating Amber Accent Pill (top-right, tablet/desktop) */}
                <div
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#FFB020] text-[#142344] text-[11px] font-extrabold shadow-md absolute top-2 right-2 z-20 animate-float-slow"
                  aria-hidden="true"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>QR Tamper-Proof</span>
                </div>

                {/* Floating Navy Accent Pill (bottom-left, tablet/desktop) */}
                <div
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#142344] dark:bg-[#FAF3E3] text-[#FAF3E3] dark:text-[#142344] text-[11px] font-bold shadow-md border border-[#243966] dark:border-[#E0CFAF] absolute bottom-2 left-2 z-20 animate-float-reverse"
                  aria-hidden="true"
                >
                  <Clock className="w-3.5 h-3.5 text-[#FFB020] dark:text-[#142344]" />
                  <span>Audited Claim Trail</span>
                </div>
              </div>
            </div>

            {/* Anchoring Navy Bottom Feature Strip (Matching Reference Bottom Band) */}
            <div className="bg-[#142344] dark:bg-[#080F1E] text-[#FAF3E3] px-5 sm:px-10 lg:px-14 py-4 sm:py-5 border-t border-[#223562] dark:border-[#243966]">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-5">
                {[
                  { value: tL.stats.qrValue, label: tL.stats.qrLabel },
                  { value: tL.stats.paperValue, label: tL.stats.paperLabel },
                  { value: tL.stats.claimValue, label: tL.stats.claimLabel },
                  { value: tL.stats.vaultValue, label: tL.stats.vaultLabel },
                ].map((stat) => (
                  <div key={stat.label} className="flex items-center gap-2.5 min-w-0">
                    <span className="w-5 h-5 rounded-full bg-[#FFB020]/20 text-[#FFB020] flex items-center justify-center shrink-0">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </span>
                    <div className="min-w-0 leading-snug">
                      <span className="font-display font-extrabold text-sm text-[#FAF3E3] mr-1.5">
                        {stat.value}
                      </span>
                      <span className="text-xs text-[#C4CEDF]">{stat.label}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Main Content Sections */}
      <div className="max-w-7xl xl:max-w-[1440px] mx-auto px-3.5 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-20 sm:space-y-24">
        {/* 2. CURATED CAPABILITIES GRID */}
        <section id="capabilities" className="space-y-10 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#142344] dark:text-[#FFB020]">
              <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
              <span>{tL.capabilitiesEyebrow}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight leading-tight">
              {tL.capabilitiesHeading}
            </h2>
            <p className="text-sm sm:text-base text-[#36486B] dark:text-[#B8C4DC]">
              {tL.capabilitiesSub}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {[
              {
                title: 'QR Token Vault',
                subtitle: 'Cryptographic Proof',
                icon: QrCode,
                desc: 'Instant verification without exposing private buyer phone numbers or home addresses.',
              },
              {
                title: 'Multi-Store Wallet',
                subtitle: 'Unified Access',
                icon: Layers,
                desc: 'Consolidate electronics, home appliances, and audio gear from every partner store.',
              },
              {
                title: 'Audited Claims',
                subtitle: 'Transparent Service',
                icon: FileText,
                desc: 'Track inspection, merchant review, repair progress, and fulfillment live.',
              },
              {
                title: 'POS Terminal',
                subtitle: 'Merchant Direct',
                icon: Store,
                desc: 'Generate invoices and issue verifiable digital warranties instantly at checkout.',
              },
              {
                title: 'Expiry Alerts',
                subtitle: 'Proactive Reminders',
                icon: Clock,
                desc: 'Automatic notifications before policy terms lapse so coverage never slips away.',
              },
              {
                title: 'Fraud Shield',
                subtitle: 'Zero Duplication',
                icon: ShieldCheck,
                desc: 'Single-use serial tracking and audited claim locking prevent duplicate filings.',
              },
            ].map((item, idx) => {
              const Icon = item.icon;
              return (
                <div
                  key={item.title}
                  className="group relative bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] rounded-3xl p-6 sm:p-7 overflow-hidden hover:-translate-y-1 hover:shadow-[0_18px_40px_-20px_rgba(20,35,68,0.22)] dark:hover:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.55)] hover:border-[#142344]/40 dark:hover:border-[#FFB020]/60 transition-all duration-300"
                >
                  {/* Subtle geometric corner circle */}
                  <div
                    className={`pointer-events-none absolute -top-6 -right-6 w-20 h-20 rounded-full transition-transform duration-300 group-hover:scale-110 ${
                      idx % 2 === 0
                        ? 'bg-[#FFB020]/18'
                        : 'bg-[#142344]/6 dark:bg-[#FAF3E3]/8'
                    }`}
                    aria-hidden="true"
                  />

                  <div className="relative flex items-start gap-4">
                    <div className="w-12 h-12 rounded-2xl bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] flex items-center justify-center shrink-0 shadow-xs group-hover:bg-[#FFB020] group-hover:text-[#142344] transition-colors">
                      <Icon className="w-5 h-5" />
                    </div>
                    <div className="space-y-1.5">
                      <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#B87300] dark:text-[#FFB020]">
                        {item.subtitle}
                      </div>
                      <h3 className="font-display text-lg font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
                        {item.title}
                      </h3>
                      <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] leading-relaxed">
                        {item.desc}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 3. SHOWCASE PILLARS (60-30-10 Alternating Contrast) */}
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-7">
          {/* Pillar 1: Linen */}
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] p-7 sm:p-8 rounded-[2rem] border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs space-y-5 flex flex-col justify-between hover:-translate-y-0.5 transition-all">
            <div className="space-y-4">
              <div className="bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2A4070] w-12 h-12 rounded-2xl flex items-center justify-center">
                <QrCode className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.14em] font-extrabold text-[#B87300] dark:text-[#FFB020]">
                  Zero Privacy Leaks
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                  Instant QR Verification
                </h3>
              </div>
              <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] leading-relaxed">
                Every item receives a cryptographic verification token. Authorized service centers
                scan and validate warranty terms instantly without accessing private customer contact
                details.
              </p>
            </div>
            <div className="pt-3 border-t border-[#E6D6B8] dark:border-[#243966] text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#FFB020]" />
              <span>Cryptographic proof of purchase</span>
            </div>
          </div>

          {/* Pillar 2: Featured Deep Navy */}
          <div className="bg-[#142344] dark:bg-[#192D5A] text-[#FAF3E3] p-7 sm:p-8 rounded-[2rem] border border-[#243966] dark:border-[#FFB020]/50 shadow-lg space-y-5 flex flex-col justify-between relative overflow-hidden hover:-translate-y-0.5 transition-all">
            <div
              className="pointer-events-none absolute -bottom-10 -right-10 w-36 h-36 rounded-full bg-[#FFB020]/15"
              aria-hidden="true"
            />
            <div className="relative space-y-4">
              <div className="bg-[#FFB020] text-[#142344] w-12 h-12 rounded-2xl flex items-center justify-center shadow-xs">
                <Layers className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.14em] font-extrabold text-[#FFB020]">
                  One Sovereign Vault
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#FAF3E3]">
                  Universal Customer Wallet
                </h3>
              </div>
              <p className="text-sm text-[#C4CEDF] leading-relaxed">
                Never hunt through physical drawers or scattered email inboxes again. Purchases made
                at any certified merchant automatically link to your universal warranty account.
              </p>
            </div>
            <div className="relative pt-3 border-t border-[#263C6E] text-xs font-bold text-[#FAF3E3] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#FFB020]" />
              <span>Cross-retailer purchase linking</span>
            </div>
          </div>

          {/* Pillar 3: Linen */}
          <div className="md:col-span-2 lg:col-span-1 bg-[#FAF3E3] dark:bg-[#101D38] p-7 sm:p-8 rounded-[2rem] border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs space-y-5 flex flex-col justify-between hover:-translate-y-0.5 transition-all">
            <div className="space-y-4">
              <div className="bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2A4070] w-12 h-12 rounded-2xl flex items-center justify-center">
                <RefreshCw className="w-6 h-6" />
              </div>
              <div className="space-y-1.5">
                <span className="text-[11px] uppercase tracking-[0.14em] font-extrabold text-[#B87300] dark:text-[#FFB020]">
                  Full Transparency
                </span>
                <h3 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                  Audited Claim Lifecycle
                </h3>
              </div>
              <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] leading-relaxed">
                Follow every step of repair, replacement, or warranty settlement. Complete
                chronological audit logs ensure both consumer and merchant share an undisputed
                record.
              </p>
            </div>
            <div className="pt-3 border-t border-[#E6D6B8] dark:border-[#243966] text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#FFB020]" />
              <span>Immutable timestamped event trails</span>
            </div>
          </div>
        </section>

        {/* 4. HOW IT WORKS (Playful 60-30-10 Stacked Editorial Trio) */}
        <section id="how-it-works" className="space-y-10 scroll-mt-24">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#142344] dark:text-[#FFB020]">
                <span className="w-2 h-2 rounded-full bg-[#142344] dark:bg-[#FFB020]" />
                <span>{tL.howEyebrow}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
                {tL.howHeading}
              </h2>
            </div>
            <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] max-w-md">
              {tL.howSub}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6">
            {/* Step 01 - Cream */}
            <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] p-7 space-y-4 shadow-xs">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                  01
                </span>
                <span className="px-3 py-1 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[11px] font-bold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                  POS Issuance
                </span>
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                Issued at Checkout
              </h3>
              <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] leading-relaxed">
                Retailers ring up purchases in the POS terminal, record unit serial numbers, and
                mint digital warranty certificates alongside the customer invoice.
              </p>
            </div>

            {/* Step 02 - Navy */}
            <div className="bg-[#142344] dark:bg-[#192D5A] text-[#FAF3E3] rounded-3xl border border-[#243966] dark:border-[#FFB020]/50 p-7 space-y-4 shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-extrabold text-[#FAF3E3]">
                  02
                </span>
                <span className="px-3 py-1 rounded-full bg-[#1F3566] text-[11px] font-bold uppercase tracking-wider text-[#FFB020]">
                  QR Verification
                </span>
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#FAF3E3]">
                Linked &amp; Verifiable
              </h3>
              <p className="text-sm text-[#C4CEDF] leading-relaxed">
                Customers claim purchases via email or OTP verification. Any technician can scan
                the public QR token to confirm active coverage in seconds.
              </p>
            </div>

            {/* Step 03 - Amber */}
            <div className="md:col-span-2 lg:col-span-1 bg-[#FFB020] text-[#142344] rounded-3xl border border-[#E39B14] p-7 space-y-4 shadow-md">
              <div className="flex items-center justify-between">
                <span className="font-display text-3xl font-extrabold text-[#142344]">
                  03
                </span>
                <span className="px-3 py-1 rounded-full bg-[#142344] text-[11px] font-bold uppercase tracking-wider text-[#FAF3E3]">
                  Live Claims
                </span>
              </div>
              <h3 className="font-display text-xl font-extrabold text-[#142344]">
                Resolved Without Friction
              </h3>
              <p className="text-sm text-[#142344]/85 font-medium leading-relaxed">
                Submit photos and issue descriptions in under two minutes. Follow merchant review,
                service milestones, and resolution in real time.
              </p>
            </div>
          </div>
        </section>

        {/* 4.5 RETAILER PRICING IN LKR */}
        <section id="pricing" className="space-y-10 scroll-mt-24">
          <div className="text-center max-w-2xl mx-auto space-y-3">
            <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#142344] dark:text-[#FFB020]">
              <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
              <span>{tL.pricingEyebrow}</span>
            </div>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-[2.65rem] font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight leading-tight">
              {tL.pricingHeading}
            </h2>
            <p className="text-sm sm:text-base text-[#36486B] dark:text-[#B8C4DC]">
              {tL.pricingSub}
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {RETAILER_PLANS.map((plan) => (
              <div
                key={plan.tier}
                className={`relative rounded-[2rem] p-7 sm:p-8 border flex flex-col justify-between transition-all hover:-translate-y-0.5 ${
                  plan.recommended
                    ? 'bg-[#142344] dark:bg-[#192D5A] text-[#FAF3E3] border-[#FFB020] ring-1 ring-[#FFB020]/50 shadow-xl'
                    : 'bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] border-[#E0CFAF] dark:border-[#263C6E] shadow-xs'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-2">
                    <h3 className="font-display text-xl font-extrabold">{plan.name}</h3>
                    {plan.recommended && (
                      <span className="inline-flex items-center gap-1 text-[10px] font-extrabold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#FFB020] text-[#142344]">
                        <Sparkles className="w-3 h-3" />
                        {tL.mostPopular}
                      </span>
                    )}
                  </div>

                  <p
                    className={`text-xs sm:text-sm mb-5 leading-relaxed ${
                      plan.recommended ? 'text-[#C4CEDF]' : 'text-[#4D5F82] dark:text-[#B8C4DC]'
                    }`}
                  >
                    {plan.tagline}
                  </p>

                  <div className="mb-6 pb-5 border-b border-current/15">
                    <span className="font-display text-3xl sm:text-4xl font-black tabular-nums">
                      {plan.priceLabel}
                    </span>
                    <span
                      className={`text-xs font-semibold ml-1.5 ${
                        plan.recommended ? 'text-[#C4CEDF]' : 'text-[#556585] dark:text-[#98A7C4]'
                      }`}
                    >
                      {plan.cadence}
                    </span>
                  </div>

                  <ul className="space-y-3 mb-7 text-xs sm:text-sm">
                    {plan.features.map((feat) => (
                      <li key={feat} className="flex items-start gap-2.5">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.recommended
                              ? 'text-[#FFB020]'
                              : 'text-emerald-600 dark:text-emerald-400'
                          }`}
                        />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  to={
                    user?.role === 'RETAILER'
                      ? '/retailer/subscription'
                      : '/register/retailer'
                  }
                  className={`w-full py-3 rounded-full text-xs sm:text-sm font-extrabold transition flex items-center justify-center gap-2 ${
                    plan.recommended
                      ? 'bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] shadow-md'
                      : 'bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#142344]'
                  }`}
                >
                  <span>{user?.role === 'RETAILER' ? tL.managePlan : plan.cta}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 px-5 py-3.5 rounded-2xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] text-xs font-semibold text-[#36486B] dark:text-[#C4CEDF]">
            <span className="inline-flex items-center gap-1.5 font-extrabold text-[#142344] dark:text-[#FAF3E3]">
              <CreditCard className="w-4 h-4 text-[#FFB020]" />
              {tL.payHereBarTitle}
            </span>
            <span>Visa &amp; Mastercard</span>
            <span>LankaQR</span>
            <span>FriMi &amp; Local Bank Cards</span>
            <span>Cancel Anytime</span>
          </div>
        </section>

        {/* 5. TESTIMONIALS & COMMUNITY RATINGS */}
        <section
          id="reviews"
          className="space-y-8 bg-[#FAF3E3] dark:bg-[#101D38] p-6 sm:p-10 lg:p-12 rounded-[2rem] border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs scroll-mt-24"
        >
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div className="text-center lg:text-left max-w-xl mx-auto lg:mx-0 space-y-2.5">
              <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#B87300] dark:text-[#FFB020]">
                <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
                <span>{tL.reviewsEyebrow}</span>
              </div>
              <h2 className="font-display text-3xl sm:text-4xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
                {tL.reviewsHeading}
              </h2>
              <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC]">
                {tL.reviewsSub}
              </p>
            </div>

            {/* Live Rating Summary & Review CTA */}
            <div className="flex flex-col sm:flex-row items-center justify-center lg:justify-end gap-3.5 shrink-0">
              {hasLiveReviews && reviewSummary && (
                <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#F3E5C6] dark:bg-[#16274B] border border-[#DFCFAE] dark:border-[#2B4378]">
                  <div className="flex items-center gap-0.5 text-[#FFB020]" aria-hidden="true">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-3.5 h-3.5 ${
                          star <= Math.round(reviewSummary.averageRating)
                            ? 'fill-current'
                            : 'text-[#CBB893] dark:text-[#3A5388]'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="font-display text-sm font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                    {reviewSummary.averageRating.toFixed(1)}
                  </span>
                  <span className="text-xs font-semibold text-[#556585] dark:text-[#98A7C4]">
                    ({reviewSummary.totalReviews}{' '}
                    {reviewSummary.totalReviews === 1 ? 'review' : 'reviews'})
                  </span>
                </div>
              )}

              {user ? (
                <button
                  type="button"
                  onClick={() => setReviewModalOpen(true)}
                  className="min-h-[42px] px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-extrabold text-xs sm:text-sm rounded-full shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all inline-flex items-center gap-2 cursor-pointer"
                >
                  <PenLine className="w-4 h-4" />
                  <span>{myReview ? tL.editReview : tL.writeReview}</span>
                </button>
              ) : (
                <Link
                  to="/login"
                  className="min-h-[42px] px-5 py-2.5 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#142344] font-extrabold text-xs sm:text-sm rounded-full shadow-xs hover:shadow-md hover:-translate-y-0.5 transition-all inline-flex items-center gap-2"
                >
                  <Star className="w-4 h-4 fill-current text-[#FFB020] dark:text-[#142344]" />
                  <span>{tL.signInToReview}</span>
                </Link>
              )}
            </div>
          </div>

          {reviewFeedback && (
            <div
              role="status"
              className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-xs font-semibold text-emerald-800 dark:text-emerald-300 flex flex-wrap items-center justify-between gap-2"
            >
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                <span>{reviewFeedback}</span>
              </div>
              <Link
                to="/reviews"
                className="text-xs font-extrabold underline hover:opacity-80 shrink-0"
              >
                View all reviews →
              </Link>
            </div>
          )}

          {reviewsLoadError && !reviewsLoading && (
            <div className="p-3 rounded-2xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-xs text-amber-900 dark:text-amber-300 flex flex-wrap items-center justify-between gap-2">
              <span>Live community reviews could not be loaded right now. Showing featured highlights.</span>
              <button
                type="button"
                onClick={() => void loadReviews(false)}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-200/70 dark:bg-amber-900/60 font-bold hover:opacity-90 transition cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                <span>Retry</span>
              </button>
            </div>
          )}

          {reviewsLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="bg-[#F3E5C6] dark:bg-[#16274B] p-6 rounded-2xl border border-[#DFCFAE] dark:border-[#2B4378] space-y-4"
                >
                  <Skeleton className="w-24 h-4 rounded" />
                  <div className="space-y-2">
                    <Skeleton className="w-full h-3.5 rounded" />
                    <Skeleton className="w-full h-3.5 rounded" />
                    <Skeleton className="w-3/4 h-3.5 rounded" />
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
          ) : hasLiveReviews ? (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {topRatedReviews.map((review, idx) => {
                  const isOwn = user?.id === review.userId;
                  return (
                    <div
                      key={review.id}
                      className={`${idx === 2 ? 'md:col-span-2 lg:col-span-1 ' : ''}bg-[#F3E5C6] dark:bg-[#16274B] p-6 rounded-2xl border ${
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
                                onClick={() => setReviewModalOpen(true)}
                                className="px-2.5 py-0.5 rounded-full bg-[#FFB020]/20 text-[#945D00] dark:text-[#FFB020] text-[10px] font-extrabold uppercase tracking-wider hover:bg-[#FFB020]/30 transition cursor-pointer"
                              >
                                Your Review · Edit
                              </button>
                            )}
                            {user?.role === 'ADMIN' && !isOwn && (
                              <button
                                type="button"
                                onClick={() => handleAdminDeleteReview(review.id)}
                                disabled={removingReviewId === review.id}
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

              <div className="flex justify-center pt-1">
                <Link
                  to="/reviews"
                  className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#142344] hover:bg-[#1E3361] dark:bg-[#16274B] dark:hover:bg-[#1E3361] border border-[#142344] dark:border-[#2B4378] text-xs sm:text-sm font-extrabold text-[#FAF3E3] shadow-xs hover:-translate-y-0.5 transition-all group"
                >
                  <span>
                    View All Reviews{liveReviews.length > 0 ? ` (${liveReviews.length})` : ''}
                  </span>
                  <ArrowRight className="w-4 h-4 text-[#FFB020] group-hover:translate-x-0.5 transition-transform" />
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {FALLBACK_REVIEWS.map((item, idx) => (
                  <div
                    key={item.id}
                    className={`${idx === 2 ? 'md:col-span-2 lg:col-span-1 ' : ''}bg-[#F3E5C6] dark:bg-[#16274B] p-6 rounded-2xl border border-[#DFCFAE] dark:border-[#2B4378] space-y-4 flex flex-col justify-between`}
                  >
                    <div className="flex items-center gap-1 text-[#FFB020]">
                      {[...Array(item.stars)].map((_, s) => (
                        <Star key={s} className="w-4 h-4 fill-current" />
                      ))}
                    </div>
                    <p className="text-sm text-[#142344] dark:text-[#FAF3E3] leading-relaxed font-medium">
                      &ldquo;{item.quote}&rdquo;
                    </p>
                    <div className="pt-3 border-t border-[#DFCFAE] dark:border-[#243966] flex items-center justify-between">
                      <div>
                        <div className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                          {item.author}
                        </div>
                        <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                          {item.role}
                        </div>
                      </div>
                      <div className="w-9 h-9 rounded-xl bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] flex items-center justify-center">
                        <Award className="w-4 h-4" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-1">
                <p className="text-center text-xs text-[#556585] dark:text-[#98A7C4]">
                  Have experience using WarranTrack? Be the first community member to publish your
                  verified star rating and review above.
                </p>
                <Link
                  to="/reviews"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#142344] hover:bg-[#1E3361] dark:bg-[#16274B] dark:hover:bg-[#1E3361] border border-[#142344] dark:border-[#2B4378] text-xs font-extrabold text-[#FAF3E3] transition shrink-0"
                >
                  <span>View All Reviews</span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#FFB020]" />
                </Link>
              </div>
            </div>
          )}
        </section>

        {/* 6. MINIMALIST GUARANTEE STRIP */}
        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 py-6 border-y border-[#DFCFAE] dark:border-[#243966]">
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 rounded-xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] flex items-center justify-center shrink-0">
              <CreditCard className="w-4 h-4 text-[#142344] dark:text-[#FFB020]" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                PayHere &amp; LankaQR Ready
              </div>
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                Local LKR billing &amp; POS support
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 rounded-xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] flex items-center justify-center shrink-0">
              <Globe className="w-4 h-4 text-[#142344] dark:text-[#FFB020]" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                EN · සිංහල · தமிழ்
              </div>
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                Trilingual warranty verification
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 rounded-xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] flex items-center justify-center shrink-0">
              <Lock className="w-4 h-4 text-[#142344] dark:text-[#FFB020]" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                Cryptographic QR Pass
              </div>
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                Tamper-evident verification
              </div>
            </div>
          </div>
          <div className="flex items-center gap-3 p-2">
            <div className="w-10 h-10 rounded-xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] flex items-center justify-center shrink-0">
              <Smartphone className="w-4 h-4 text-[#142344] dark:text-[#FFB020]" />
            </div>
            <div>
              <div className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                Mobile-First Archive
              </div>
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                Zero faded thermal receipts
              </div>
            </div>
          </div>
        </section>

        {/* 7. DEEP NAVY CALL TO ACTION BANNER */}
        <section className="relative bg-[#142344] dark:bg-[#15274D] text-[#FAF3E3] p-8 sm:p-12 lg:p-14 rounded-[2rem] border border-[#243966] dark:border-[#FFB020]/35 shadow-xl overflow-hidden flex flex-col md:flex-row items-center justify-between gap-8">
          <NavyBannerDecor />

          <div className="relative z-10 space-y-3 max-w-xl text-center md:text-left">
            <div className="inline-flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.16em] text-[#FFB020]">
              <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
              <span>{tL.ctaEyebrow}</span>
            </div>
            <h3 className="font-display text-2xl sm:text-4xl font-extrabold text-[#FAF3E3] tracking-tight leading-tight">
              {tL.ctaHeading}
            </h3>
            <p className="text-xs sm:text-sm text-[#C4CEDF] leading-relaxed">
              {tL.ctaSub}
            </p>
          </div>

          <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3.5 w-full md:w-auto shrink-0">
            <Link
              to={user ? getDashboardRoute() : '/register'}
              className="w-full sm:w-auto px-7 py-3.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold text-xs sm:text-sm rounded-full shadow-md hover:-translate-y-0.5 transition-all text-center inline-flex items-center justify-center gap-2"
            >
              <span>{user ? tL.ctaPrimaryUser : tL.ctaPrimaryGuest}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
            {!user && (
              <Link
                to="/register/retailer"
                className="w-full sm:w-auto px-7 py-3.5 bg-transparent hover:bg-white/10 text-[#FAF3E3] border border-[#FAF3E3]/35 font-bold text-xs sm:text-sm rounded-full transition text-center"
              >
                {tL.ctaSecondary}
              </Link>
            )}
          </div>
        </section>
      </div>

      {user && (
        <PlatformReviewModal
          isOpen={reviewModalOpen}
          onClose={() => setReviewModalOpen(false)}
          existingReview={myReview}
          userRole={user.role}
          onSaved={(saved) => {
            const wasEditing = Boolean(myReview);
            setMyReview(saved);
            setReviewSummary((prev) => upsertReviewInSummary(prev, saved));
            setReviewsLoadError(false);
            void loadReviews(true);
            showReviewFeedback(
              wasEditing
                ? 'Your community review has been updated.'
                : 'Thank you! Your rating and review are now live.'
            );
          }}
          onDeleted={() => {
            setMyReview(null);
            setReviewSummary((prev) => removeReviewFromSummary(prev, (r) => r.userId === user.id));
            void loadReviews(true);
            showReviewFeedback('Your review has been removed.');
          }}
        />
      )}
    </div>
  );
};
