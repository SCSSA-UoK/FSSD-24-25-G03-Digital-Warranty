import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Loader2,
  MessageSquare,
  Plus,
  RefreshCw,
  Search,
  Send,
  Star,
  Store,
  Upload,
  Wrench,
  X,
  XCircle,
  ZoomIn,
} from 'lucide-react';
import { claimApi } from '../../api';
import { Claim, ClaimStatus } from '../../types';
import { ListCardsSkeleton } from '../../components/Skeleton';
import { ImagePreviewModal } from '../../components/ImagePreviewModal';
import { getAccessibleImageUrl } from '../../utils/imageUrl';

interface SelectedImage {
  id: string;
  file: File;
  previewUrl: string;
  name: string;
  sizeFormatted: string;
  uploading: boolean;
  serverUrl?: string;
  error?: string;
}

const ALLOWED_EXTENSIONS = ['jpg', 'jpeg', 'png'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png'];
const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5 MB per file

const formatFileSize = (bytes: number): string => {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

type CustomerTabFilter = 'ALL' | 'IN_REVIEW' | 'ACTION_REQUIRED' | 'IN_SERVICE' | 'COMPLETED';

const FILTER_TABS: { id: CustomerTabFilter; label: string }[] = [
  { id: 'ALL', label: 'All' },
  { id: 'IN_REVIEW', label: 'In Review' },
  { id: 'ACTION_REQUIRED', label: 'Action Needed' },
  { id: 'IN_SERVICE', label: 'In Service' },
  { id: 'COMPLETED', label: 'Completed' },
];

const TRACKING_STAGES = [
  { key: 'SUBMITTED', title: 'Submitted', desc: 'Claim logged', statuses: ['SUBMITTED'] as ClaimStatus[] },
  {
    key: 'REVIEW',
    title: 'Under Review',
    desc: 'Retailer assessment',
    statuses: ['UNDER_REVIEW', 'ADDITIONAL_INFO_REQUIRED'] as ClaimStatus[],
  },
  {
    key: 'SERVICE',
    title: 'In Service',
    desc: 'Approved & repairing',
    statuses: ['APPROVED', 'IN_PROGRESS'] as ClaimStatus[],
  },
  {
    key: 'COMPLETED',
    title: 'Completed',
    desc: 'Ready & resolved',
    statuses: ['COMPLETED'] as ClaimStatus[],
  },
];

const STATUS_META: Record<
  ClaimStatus,
  { label: string; badgeClass: string; dotClass: string }
> = {
  SUBMITTED: {
    label: 'Submitted',
    badgeClass:
      'bg-[#F3E5C6] text-[#8F5800] border-[#E0C184] dark:bg-[#FFB020]/15 dark:text-[#FFB020] dark:border-[#FFB020]/35',
    dotClass: 'bg-[#FFB020]',
  },
  UNDER_REVIEW: {
    label: 'Under Review',
    badgeClass:
      'bg-sky-50 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/60',
    dotClass: 'bg-sky-500',
  },
  ADDITIONAL_INFO_REQUIRED: {
    label: 'Action Needed',
    badgeClass:
      'bg-[#FFB020]/25 text-[#7A4900] border-[#FFB020]/60 dark:bg-[#FFB020]/20 dark:text-[#FFD070] dark:border-[#FFB020]/50',
    dotClass: 'bg-[#D97706] dark:bg-[#FFB020]',
  },
  APPROVED: {
    label: 'Approved',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    dotClass: 'bg-emerald-500',
  },
  IN_PROGRESS: {
    label: 'In Service',
    badgeClass:
      'bg-[#142344]/10 text-[#142344] border-[#142344]/20 dark:bg-[#7DA0E8]/20 dark:text-[#D6E4FF] dark:border-[#7DA0E8]/35',
    dotClass: 'bg-[#1F3566] dark:bg-[#7DA0E8]',
  },
  COMPLETED: {
    label: 'Completed',
    badgeClass:
      'bg-emerald-50 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/60',
    dotClass: 'bg-emerald-600',
  },
  REJECTED: {
    label: 'Rejected',
    badgeClass:
      'bg-rose-50 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/60',
    dotClass: 'bg-rose-500',
  },
  CANCELLED: {
    label: 'Cancelled',
    badgeClass:
      'bg-[#EFE2C8]/70 text-[#4D5F82] border-[#D6C39E] dark:bg-[#1B2C52] dark:text-[#98A7C4] dark:border-[#2C4375]',
    dotClass: 'bg-[#64749A]',
  },
};

const getStageIndex = (status: ClaimStatus): number => {
  switch (status) {
    case 'SUBMITTED':
      return 0;
    case 'UNDER_REVIEW':
    case 'ADDITIONAL_INFO_REQUIRED':
      return 1;
    case 'APPROVED':
    case 'IN_PROGRESS':
      return 2;
    case 'COMPLETED':
      return 3;
    default:
      return -1;
  }
};

const matchesTabFilter = (claim: Claim, tab: CustomerTabFilter): boolean => {
  switch (tab) {
    case 'IN_REVIEW':
      return claim.currentStatus === 'SUBMITTED' || claim.currentStatus === 'UNDER_REVIEW';
    case 'ACTION_REQUIRED':
      return claim.currentStatus === 'ADDITIONAL_INFO_REQUIRED';
    case 'IN_SERVICE':
      return claim.currentStatus === 'APPROVED' || claim.currentStatus === 'IN_PROGRESS';
    case 'COMPLETED':
      return claim.currentStatus === 'COMPLETED';
    case 'ALL':
    default:
      return true;
  }
};

const formatDateShort = (value?: string): string => {
  if (!value) return '';
  return new Date(value).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
};

const formatDateTime = (value?: string): string => {
  if (!value) return '';
  return new Date(value).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
};

const getStatusLabel = (status: ClaimStatus): string =>
  STATUS_META[status]?.label || status.replace(/_/g, ' ');

const getLatestNoteForStatus = (claim: Claim, status: ClaimStatus): string | undefined => {
  const history = claim.statusHistory || [];
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (history[i].newStatus === status && history[i].note) {
      return history[i].note;
    }
  }
  return undefined;
};

const getStageDate = (claim: Claim, statuses: ClaimStatus[]): string | undefined => {
  const history = claim.statusHistory || [];
  for (let i = history.length - 1; i >= 0; i -= 1) {
    if (statuses.includes(history[i].newStatus)) {
      return formatDateShort(history[i].changedAt);
    }
  }
  if (statuses.includes('SUBMITTED')) {
    return formatDateShort(claim.createdAt);
  }
  return undefined;
};

export const CustomerClaims: React.FC = () => {
  const [claims, setClaims] = useState<Claim[]>([]);
  const [loading, setLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedClaim, setSelectedClaim] = useState<Claim | null>(null);

  // Search & filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<CustomerTabFilter>('ALL');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [mobileView, setMobileView] = useState<'LIST' | 'DETAIL'>('LIST');

  // Inline page & modal feedback (replaces window.alert)
  const [actionFeedback, setActionFeedback] = useState<string | null>(null);
  const [modalError, setModalError] = useState<string | null>(null);

  // Cancel modal
  const [cancelModal, setCancelModal] = useState(false);
  const [cancelReason, setCancelReason] = useState('');

  // Reply modal & image upload state
  const [replyModal, setReplyModal] = useState(false);
  const [replyText, setReplyText] = useState('');
  const [replyImages, setReplyImages] = useState<SelectedImage[]>([]);
  const [replyUploadError, setReplyUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const replyFileInputRef = useRef<HTMLInputElement | null>(null);
  const replyImagesRef = useRef<SelectedImage[]>([]);
  replyImagesRef.current = replyImages;

  // Feedback modal
  const [feedbackModal, setFeedbackModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState<number | null>(null);
  const [feedbackText, setFeedbackText] = useState('');

  // Image preview lightbox
  const [previewModalImage, setPreviewModalImage] = useState<{ url: string; title?: string } | null>(
    null
  );

  const [submitting, setSubmitting] = useState(false);
  const selectedIdRef = useRef<string | null>(null);
  selectedIdRef.current = selectedClaim?.id || null;

  useEffect(() => {
    return () => {
      replyImagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    };
  }, []);

  const closeCancelModal = () => {
    if (submitting) return;
    setCancelModal(false);
    setCancelReason('');
    setModalError(null);
  };

  const closeReplyModal = () => {
    if (submitting) return;
    setReplyModal(false);
    setReplyText('');
    setReplyUploadError(null);
    setModalError(null);
    replyImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
    setReplyImages([]);
  };

  const closeFeedbackModal = () => {
    if (submitting) return;
    setFeedbackModal(false);
    setFeedbackText('');
    setRating(5);
    setHoverRating(null);
    setModalError(null);
  };

  // Close active modal on Escape key
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape' || submitting) return;
      if (cancelModal) {
        setCancelModal(false);
        setCancelReason('');
        setModalError(null);
      } else if (replyModal) {
        setReplyModal(false);
        setReplyText('');
        setReplyUploadError(null);
        setModalError(null);
        replyImagesRef.current.forEach((img) => URL.revokeObjectURL(img.previewUrl));
        setReplyImages([]);
      } else if (feedbackModal) {
        setFeedbackModal(false);
        setFeedbackText('');
        setRating(5);
        setHoverRating(null);
        setModalError(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [cancelModal, replyModal, feedbackModal, submitting]);

  const processReplyFiles = (fileList: File[]) => {
    setReplyUploadError(null);
    setModalError(null);
    if (!fileList || fileList.length === 0) return;

    const validFiles: File[] = [];
    const errors: string[] = [];

    fileList.forEach((file) => {
      const ext = file.name.split('.').pop()?.toLowerCase() || '';
      const isExtAllowed = ALLOWED_EXTENSIONS.includes(ext);
      const isMimeAllowed = ALLOWED_MIME_TYPES.includes(file.type);

      if (!isExtAllowed || (!isMimeAllowed && file.type)) {
        errors.push(`"${file.name}" is not supported. Only JPG, JPEG, and PNG are allowed.`);
        return;
      }

      if (file.size > MAX_FILE_SIZE) {
        errors.push(`"${file.name}" exceeds the 5 MB limit (${formatFileSize(file.size)}).`);
        return;
      }

      validFiles.push(file);
    });

    if (errors.length > 0) {
      setReplyUploadError(errors.join(' '));
    }

    if (validFiles.length === 0) return;

    const newItems: SelectedImage[] = validFiles.map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).substring(2, 9)}`,
      file,
      previewUrl: URL.createObjectURL(file),
      name: file.name,
      sizeFormatted: formatFileSize(file.size),
      uploading: true,
    }));

    setReplyImages((prev) => [...prev, ...newItems]);

    newItems.forEach(async (item) => {
      try {
        const res = await claimApi.uploadEvidence(item.file);
        setReplyImages((prev) =>
          prev.map((img) =>
            img.id === item.id ? { ...img, uploading: false, serverUrl: res.url } : img
          )
        );
      } catch (err: any) {
        const msg = err.response?.data?.message || 'Upload failed. Please retry or remove.';
        setReplyImages((prev) =>
          prev.map((img) => (img.id === item.id ? { ...img, uploading: false, error: msg } : img))
        );
      }
    });
  };

  const handleRemoveReplyImage = (id: string) => {
    setReplyImages((prev) => {
      const target = prev.find((img) => img.id === id);
      if (target) {
        URL.revokeObjectURL(target.previewUrl);
      }
      return prev.filter((img) => img.id !== id);
    });
  };

  const fetchClaims = async (silent = false) => {
    try {
      if (!silent) setLoading(true);
      else setIsRefreshing(true);

      const res = await claimApi.getCustomerClaims();
      const list = res.content || [];
      setClaims(list);

      const currentId = selectedIdRef.current;
      if (currentId) {
        const found = list.find((c) => c.id === currentId);
        if (found) {
          const updated = await claimApi.getClaimById(found.id);
          setSelectedClaim(updated);
        } else if (list.length > 0) {
          setSelectedClaim(list[0]);
        } else {
          setSelectedClaim(null);
        }
      } else if (list.length > 0) {
        setSelectedClaim(list[0]);
      }
    } catch (err) {
      console.error('Failed to load customer claims', err);
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchClaims();
    const onRefresh = () => fetchClaims(true);
    window.addEventListener('warrantrack:refresh', onRefresh);
    return () => window.removeEventListener('warrantrack:refresh', onRefresh);
  }, []);

  const handleSelectClaim = async (claim: Claim) => {
    setSelectedClaim(claim);
    setMobileView('DETAIL');
    try {
      const fresh = await claimApi.getClaimById(claim.id);
      if (selectedIdRef.current === claim.id) {
        setSelectedClaim(fresh);
      }
    } catch {
      // Keep optimistic selection from list if detail refresh fails
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCancelSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const updated = await claimApi.cancelClaim(selectedClaim.id, cancelReason.trim());
      setSelectedClaim(updated);
      setCancelModal(false);
      setCancelReason('');
      setActionFeedback(`Claim #${updated.id.slice(0, 8)} has been cancelled.`);
      await fetchClaims(true);
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Unable to cancel claim. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim) return;

    if (replyImages.some((img) => img.uploading)) {
      setModalError('Please wait for image uploads to finish before sending.');
      return;
    }

    if (replyImages.some((img) => img.error)) {
      setModalError('Remove or re-upload failed images before sending.');
      return;
    }

    if (!replyText.trim() && replyImages.length === 0) {
      setModalError('Please add response details or attach at least one supporting image.');
      return;
    }

    setModalError(null);
    setSubmitting(true);
    try {
      const evidenceUrls = replyImages
        .map((img) => img.serverUrl)
        .filter((url): url is string => Boolean(url));

      const updated = await claimApi.replyInfo(
        selectedClaim.id,
        replyText.trim() || undefined,
        evidenceUrls.length > 0 ? evidenceUrls : undefined
      );

      setSelectedClaim(updated);
      setReplyModal(false);
      setReplyText('');
      setReplyUploadError(null);
      replyImages.forEach((img) => URL.revokeObjectURL(img.previewUrl));
      setReplyImages([]);
      setActionFeedback('Information sent to the retailer. Your claim is back under review.');
      await fetchClaims(true);
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Unable to send response. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedClaim) return;
    setModalError(null);
    setSubmitting(true);
    try {
      const updated = await claimApi.submitFeedback(
        selectedClaim.id,
        rating,
        feedbackText.trim() || undefined
      );
      setSelectedClaim(updated);
      setFeedbackModal(false);
      setFeedbackText('');
      setRating(5);
      setHoverRating(null);
      setActionFeedback('Thank you! Your service rating has been recorded.');
      await fetchClaims(true);
    } catch (err: any) {
      setModalError(err.response?.data?.message || 'Unable to submit rating. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  // Tab counts
  const counts = useMemo<Record<CustomerTabFilter, number>>(
    () => ({
      ALL: claims.length,
      IN_REVIEW: claims.filter((c) => matchesTabFilter(c, 'IN_REVIEW')).length,
      ACTION_REQUIRED: claims.filter((c) => matchesTabFilter(c, 'ACTION_REQUIRED')).length,
      IN_SERVICE: claims.filter((c) => matchesTabFilter(c, 'IN_SERVICE')).length,
      COMPLETED: claims.filter((c) => matchesTabFilter(c, 'COMPLETED')).length,
    }),
    [claims]
  );

  // Filtered claims
  const filteredClaims = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return claims.filter((c) => {
      if (!matchesTabFilter(c, activeTab)) return false;
      if (!q) return true;
      return (
        c.productName?.toLowerCase().includes(q) ||
        c.retailerBusinessName?.toLowerCase().includes(q) ||
        c.serialNumber?.toLowerCase().includes(q) ||
        c.id?.toLowerCase().includes(q) ||
        c.issueDescription?.toLowerCase().includes(q)
      );
    });
  }, [claims, activeTab, searchQuery]);

  // Keep selectedClaim synced with current filters
  useEffect(() => {
    if (filteredClaims.length > 0) {
      const stillPresent = filteredClaims.find((c) => c.id === selectedClaim?.id);
      if (!stillPresent) {
        setSelectedClaim(filteredClaims[0]);
      }
    } else {
      setSelectedClaim(null);
    }
  }, [filteredClaims, selectedClaim?.id]);

  const handleSelectTab = (tab: CustomerTabFilter) => {
    setActiveTab(tab);
    setMobileView('LIST');
  };

  const renderStatusBadge = (status: ClaimStatus) => {
    const config = STATUS_META[status] || {
      label: status.replace(/_/g, ' '),
      badgeClass:
        'bg-[#EFE2C8] text-[#142344] border-[#D6C39E] dark:bg-[#1B2C52] dark:text-[#FAF3E3] dark:border-[#2C4375]',
      dotClass: 'bg-[#556585]',
    };
    return (
      <span
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold border whitespace-nowrap ${config.badgeClass}`}
      >
        <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${config.dotClass}`} />
        {config.label}
      </span>
    );
  };

  const selectedStage = selectedClaim ? getStageIndex(selectedClaim.currentStatus) : -1;
  const isClosedNegative =
    selectedClaim?.currentStatus === 'REJECTED' || selectedClaim?.currentStatus === 'CANCELLED';
  const latestInfoPrompt = selectedClaim
    ? getLatestNoteForStatus(selectedClaim, 'ADDITIONAL_INFO_REQUIRED')
    : undefined;
  const displayedRating = hoverRating ?? rating;

  return (
    <div className="space-y-4 sm:space-y-5 max-w-7xl mx-auto pb-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3.5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
            My Claims &amp; Tracking
          </h1>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
            Track retailer assessments, repair updates, and warranty service milestones in real time.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fetchClaims(true)}
            disabled={isRefreshing}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full border border-[#D6C39E] dark:border-[#263C6E] bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] text-xs font-bold transition shadow-2xs cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <Link
            to="/customer/submit-claim"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold shadow-xs hover:-translate-y-0.5 transition-all"
          >
            <Send className="w-3.5 h-3.5" /> Submit New Claim
          </Link>
        </div>
      </div>

      {/* Inline Action Success Banner */}
      {actionFeedback && (
        <div
          role="status"
          className="px-4 py-3 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800/60 text-emerald-900 dark:text-emerald-200 text-xs sm:text-sm font-medium flex items-center justify-between gap-3"
        >
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{actionFeedback}</span>
          </div>
          <button
            type="button"
            onClick={() => setActionFeedback(null)}
            aria-label="Dismiss notification"
            className="p-1 rounded-full hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-700 dark:text-emerald-300 cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Action-Required Alert Strip */}
      {counts.ACTION_REQUIRED > 0 && activeTab !== 'ACTION_REQUIRED' && (
        <div className="px-4 py-3 rounded-2xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#FFB020] flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 shadow-2xs">
          <div className="flex items-center gap-2.5 text-xs sm:text-sm text-[#142344] dark:text-[#FAF3E3]">
            <span className="p-2 rounded-xl bg-[#FFB020] text-[#142344] shrink-0">
              <MessageSquare className="w-4 h-4" />
            </span>
            <span>
              <strong>
                {counts.ACTION_REQUIRED} claim{counts.ACTION_REQUIRED > 1 ? 's' : ''}
              </strong>{' '}
              need{counts.ACTION_REQUIRED === 1 ? 's' : ''} your reply or additional photos before review can continue.
            </span>
          </div>
          <button
            type="button"
            onClick={() => handleSelectTab('ACTION_REQUIRED')}
            className="px-4 py-2 rounded-full bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] hover:opacity-90 text-xs font-bold transition self-start sm:self-auto shrink-0 cursor-pointer"
          >
            Review Now
          </button>
        </div>
      )}

      {/* Unified Filter Tabs & Search Bar */}
      <div className="p-3 bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-2xs flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Stage Filter Pills */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 lg:pb-0">
          {FILTER_TABS.map((tab) => {
            const isSelected = activeTab === tab.id;
            const count = counts[tab.id];
            const highlightAction = tab.id === 'ACTION_REQUIRED' && count > 0 && !isSelected;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => handleSelectTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer border ${
                  isSelected
                    ? 'bg-[#142344] text-[#FAF3E3] border-[#142344] dark:bg-[#FFB020] dark:text-[#142344] dark:border-[#FFB020] shadow-2xs'
                    : 'bg-[#F3E5C6]/65 dark:bg-[#16274B] text-[#36486B] dark:text-[#C4CEDF] border-[#E0CFAF] dark:border-[#263C6E] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52]'
                }`}
              >
                <span>{tab.label}</span>
                <span
                  className={`px-1.5 py-0.5 rounded-full text-[10px] leading-none tabular-nums font-extrabold ${
                    isSelected
                      ? 'bg-[#FAF3E3]/20 text-[#FAF3E3] dark:bg-[#142344]/15 dark:text-[#142344]'
                      : highlightAction
                      ? 'bg-[#FFB020] text-[#142344]'
                      : 'bg-[#FAF3E3] dark:bg-[#0C162B] text-[#142344] dark:text-[#FAF3E3]'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search Input & Counter */}
        <div className="flex items-center gap-2.5 lg:w-[360px] xl:w-[400px] shrink-0">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#556585] dark:text-[#98A7C4] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search product, retailer, S/N, ID..."
              aria-label="Search warranty claims"
              className="w-full pl-9 pr-8 py-2 rounded-xl border border-[#D6C39E] dark:border-[#263C6E] bg-white/80 dark:bg-[#0D182E] text-xs sm:text-sm text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#6E7D9B] focus:outline-none focus:ring-2 focus:ring-[#142344]/25 dark:focus:ring-[#FFB020]/40 transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#556585] hover:text-[#142344] dark:text-[#98A7C4] dark:hover:text-[#FAF3E3] p-0.5 cursor-pointer"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {(searchQuery || activeTab !== 'ALL') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setActiveTab('ALL');
              }}
              className="px-3 py-2 rounded-xl text-xs font-bold text-[#142344] dark:text-[#FFB020] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition shrink-0 cursor-pointer"
            >
              Reset
            </button>
          )}
        </div>
      </div>

      {/* Mobile View Switcher (< lg) */}
      <div className="grid grid-cols-2 lg:hidden gap-1 p-1 bg-[#EFE2C8] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] text-xs font-bold">
        <button
          type="button"
          onClick={() => setMobileView('LIST')}
          className={`py-2 rounded-xl text-center transition cursor-pointer ${
            mobileView === 'LIST'
              ? 'bg-[#142344] text-[#FAF3E3] dark:bg-[#FFB020] dark:text-[#142344] shadow-2xs'
              : 'text-[#4D5F82] dark:text-[#98A7C4]'
          }`}
        >
          Claims ({filteredClaims.length})
        </button>
        <button
          type="button"
          onClick={() => setMobileView('DETAIL')}
          disabled={!selectedClaim}
          className={`py-2 rounded-xl text-center transition cursor-pointer disabled:opacity-40 ${
            mobileView === 'DETAIL'
              ? 'bg-[#142344] text-[#FAF3E3] dark:bg-[#FFB020] dark:text-[#142344] shadow-2xs'
              : 'text-[#4D5F82] dark:text-[#98A7C4]'
          }`}
        >
          {selectedClaim ? 'Tracking Details' : 'No Selection'}
        </button>
      </div>

      {/* Main Master–Detail Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:items-stretch">
        {/* Left Claims Queue */}
        <section
          aria-label="Claims list"
          className={`lg:col-span-4 bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs flex flex-col lg:relative overflow-hidden ${
            mobileView === 'DETAIL' ? 'hidden lg:flex' : 'flex'
          }`}
        >
          <div className="flex flex-col flex-1 min-h-0 lg:absolute lg:inset-0">
            <div className="px-4 py-3 border-b border-[#E0CFAF] dark:border-[#243966] bg-[#EFE2C8]/65 dark:bg-[#16274B]/70 flex items-center justify-between gap-2 shrink-0">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                Claims Queue
              </span>
              <span className="text-[11px] font-bold text-[#4D5F82] dark:text-[#98A7C4] tabular-nums">
                Showing {filteredClaims.length} of {claims.length}
              </span>
            </div>

            <div className="p-2.5 space-y-2 overflow-y-auto flex-1 min-h-0">
            {loading ? (
              <div className="p-1.5">
                <ListCardsSkeleton count={4} variant="claim" label="Loading your claims" />
              </div>
            ) : filteredClaims.length === 0 ? (
              <div className="px-6 py-12 text-center space-y-3">
                <div className="w-12 h-12 rounded-2xl bg-[#EFE2C8] dark:bg-[#16274B] text-[#142344] dark:text-[#FFB020] flex items-center justify-center mx-auto">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                    {claims.length === 0 ? 'No claims submitted yet' : 'No matching claims'}
                  </h3>
                  <p className="text-xs text-[#556585] dark:text-[#98A7C4] max-w-xs mx-auto leading-relaxed">
                    {claims.length === 0
                      ? 'Need repair or replacement coverage on a registered product? Submit a claim to start tracking.'
                      : 'Try clearing your search term or switching the status filter.'}
                  </p>
                </div>
                {claims.length === 0 ? (
                  <Link
                    to="/customer/submit-claim"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold transition"
                  >
                    <Send className="w-3.5 h-3.5" /> Submit First Claim
                  </Link>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('');
                      setActiveTab('ALL');
                    }}
                    className="px-4 py-2 rounded-full bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] text-xs font-bold transition cursor-pointer"
                  >
                    Show All Claims
                  </button>
                )}
              </div>
            ) : (
              filteredClaims.map((claim) => {
                const isSelected = selectedClaim?.id === claim.id;
                const needsInfo = claim.currentStatus === 'ADDITIONAL_INFO_REQUIRED';
                const stage = getStageIndex(claim.currentStatus);

                return (
                  <button
                    key={claim.id}
                    type="button"
                    onClick={() => handleSelectClaim(claim)}
                    className={`w-full text-left p-3.5 rounded-2xl border transition-all cursor-pointer ${
                      isSelected
                        ? 'bg-[#EFE2C8] dark:bg-[#18294D] border-[#142344] dark:border-[#FFB020] shadow-xs'
                        : 'bg-white/75 dark:bg-[#0D182E]/80 border-[#E5D6B8] dark:border-[#243966] hover:border-[#C5B089] dark:hover:border-[#395591] hover:bg-[#F3E5C6]/55 dark:hover:bg-[#142344]/70'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-sm text-[#142344] dark:text-[#FAF3E3] truncate">
                          {claim.productName}
                        </div>
                        <div className="text-[11px] text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5 mt-0.5">
                          <Store className="w-3 h-3 shrink-0" />
                          <span className="truncate">{claim.retailerBusinessName || 'Partner Store'}</span>
                          <span className="font-mono opacity-75 shrink-0">#{claim.id.slice(0, 8)}</span>
                        </div>
                      </div>
                      <div className="shrink-0">{renderStatusBadge(claim.currentStatus)}</div>
                    </div>

                    <p className="text-xs text-[#36486B] dark:text-[#B8C4DC] line-clamp-2 mt-2 leading-relaxed">
                      {claim.issueDescription}
                    </p>

                    <div className="mt-2.5 pt-2 border-t border-[#E0CFAF]/70 dark:border-[#243966] flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[#556585] dark:text-[#8E9EB8] tabular-nums">
                        {formatDateShort(claim.createdAt)}
                      </span>

                      {needsInfo ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-[#FFB020] text-[#142344]">
                          Reply needed
                        </span>
                      ) : stage >= 0 ? (
                        <div
                          className="flex items-center gap-1"
                          aria-label={`Stage ${stage + 1} of 4`}
                        >
                          {TRACKING_STAGES.map((st, idx) => (
                            <span
                              key={st.key}
                              className={`h-1.5 w-3.5 rounded-full ${
                                stage > idx
                                  ? 'bg-emerald-500'
                                  : stage === idx
                                  ? 'bg-[#142344] dark:bg-[#FFB020]'
                                  : 'bg-[#D6C39E]/70 dark:bg-[#263C6E]'
                              }`}
                            />
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#64749A]">
                          Closed
                        </span>
                      )}
                    </div>
                  </button>
                );
              })
            )}
            </div>
          </div>
        </section>

        {/* Right Tracking Detail Workspace */}
        <section
          aria-label="Claim tracking details"
          className={`lg:col-span-8 lg:min-h-[420px] bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs overflow-hidden ${
            mobileView === 'LIST' ? 'hidden lg:block' : 'block'
          }`}
        >
          {selectedClaim ? (
            <div>
              {/* Mobile Back Strip */}
              <div className="px-4 py-2.5 bg-[#EFE2C8] dark:bg-[#16274B] border-b border-[#E0CFAF] dark:border-[#243966] lg:hidden flex items-center justify-between">
                <button
                  type="button"
                  onClick={() => setMobileView('LIST')}
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-[#142344] dark:text-[#FAF3E3] cursor-pointer"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Claims ({filteredClaims.length})
                </button>
                <span className="text-xs font-mono font-bold text-[#4D5F82] dark:text-[#FFB020]">
                  #{selectedClaim.id.slice(0, 8)}
                </span>
              </div>

              {/* Navy Hero Header */}
              <div className="bg-[#142344] dark:bg-[#0D1933] text-[#FAF3E3] p-5 sm:p-6">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3.5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-[#1F3566] border border-[#2F4A87] text-[#FAF3E3]">
                        Claim #{selectedClaim.id.slice(0, 8)}
                      </span>
                      <button
                        type="button"
                        onClick={() => handleCopy(selectedClaim.id, 'cust-claim-id')}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B8C4DC] hover:text-[#FFB020] transition cursor-pointer"
                        title="Copy full Claim ID"
                      >
                        {copiedId === 'cust-claim-id' ? (
                          <>
                            <Check className="w-3 h-3 text-emerald-400" /> Copied
                          </>
                        ) : (
                          <>
                            <Copy className="w-3 h-3" /> Copy ID
                          </>
                        )}
                      </button>
                      <span className="text-[11px] text-[#9EB0D1]">
                        Submitted {formatDateShort(selectedClaim.createdAt)}
                      </span>
                    </div>

                    <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#FAF3E3] tracking-tight leading-snug">
                      {selectedClaim.productName}
                    </h2>

                    <div className="flex items-center gap-2.5 text-xs text-[#C4CEDF] flex-wrap">
                      <span className="inline-flex items-center gap-1.5 font-medium">
                        <Store className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
                        {selectedClaim.retailerBusinessName || 'Partner Store'}
                      </span>
                      {selectedClaim.serialNumber && (
                        <span className="font-mono text-[11px] px-2 py-0.5 rounded-md bg-[#1B2F5B] border border-[#2E4985] text-[#FAF3E3] break-all max-w-full">
                          S/N: {selectedClaim.serialNumber}
                        </span>
                      )}
                      {selectedClaim.resolutionType && (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FFB020]/20 border border-[#FFB020]/50 text-[#FFB020] text-[11px] font-bold">
                          <CheckCircle2 className="w-3 h-3" /> {selectedClaim.resolutionType}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 self-start">{renderStatusBadge(selectedClaim.currentStatus)}</div>
                </div>
              </div>

              {/* 4-Step Connected Tracking Stepper OR Closed Notice */}
              {!isClosedNegative ? (
                <div className="px-3 py-4 sm:px-6 sm:py-5 bg-[#EFE2C8]/55 dark:bg-[#142344]/60 border-b border-[#E0CFAF] dark:border-[#243966]">
                  <div className="relative">
                    {/* Track line behind circles */}
                    <div
                      aria-hidden="true"
                      className="absolute left-[12.5%] right-[12.5%] top-4 h-1 rounded-full bg-[#D6C39E] dark:bg-[#243966]"
                    >
                      <div
                        className="h-full rounded-full bg-emerald-600 transition-all duration-300"
                        style={{
                          width: `${Math.max(0, Math.min(100, (selectedStage / 3) * 100))}%`,
                        }}
                      />
                    </div>

                    <div className="relative z-10 grid grid-cols-4 gap-1 sm:gap-2 text-center">
                      {TRACKING_STAGES.map((stage, idx) => {
                        const isDone = selectedStage > idx;
                        const isCurrent = selectedStage === idx;
                        const isPausedForInfo =
                          isCurrent && selectedClaim.currentStatus === 'ADDITIONAL_INFO_REQUIRED';
                        const stageDate =
                          isDone || isCurrent ? getStageDate(selectedClaim, stage.statuses) : undefined;

                        return (
                          <div key={stage.key} className="flex flex-col items-center">
                            <div
                              className={`w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold transition-all border-2 ${
                                isDone
                                  ? 'bg-emerald-600 border-emerald-600 text-white'
                                  : isPausedForInfo
                                  ? 'bg-[#FFB020] border-[#142344] dark:border-[#FAF3E3] text-[#142344] ring-4 ring-[#FFB020]/30'
                                  : isCurrent
                                  ? 'bg-[#142344] dark:bg-[#FFB020] border-[#142344] dark:border-[#FFB020] text-[#FAF3E3] dark:text-[#142344] ring-4 ring-[#142344]/15 dark:ring-[#FFB020]/25'
                                  : 'bg-[#FAF3E3] dark:bg-[#101D38] border-[#D6C39E] dark:border-[#2E467A] text-[#556585] dark:text-[#8E9EB8]'
                              }`}
                            >
                              {isDone ? <Check className="w-4 h-4" /> : idx + 1}
                            </div>
                            <div className="mt-2 text-[10px] sm:text-xs font-bold text-[#142344] dark:text-[#FAF3E3] leading-tight">
                              {stage.title}
                            </div>
                            <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] hidden sm:block mt-0.5">
                              {stageDate || stage.desc}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="px-5 py-4 sm:px-6 bg-rose-50/80 dark:bg-rose-950/30 border-b border-rose-200 dark:border-rose-800/60 flex items-start gap-3">
                  <XCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div className="space-y-1 text-xs sm:text-sm">
                    <div className="font-bold text-rose-900 dark:text-rose-200">
                      {selectedClaim.currentStatus === 'REJECTED'
                        ? 'Claim Rejected by Retailer'
                        : 'Claim Cancelled'}
                    </div>
                    <p className="text-rose-800 dark:text-rose-300 leading-relaxed">
                      {selectedClaim.decisionReason ||
                        selectedClaim.cancellationReason ||
                        getLatestNoteForStatus(selectedClaim, selectedClaim.currentStatus) ||
                        'This warranty claim is closed and no further service updates are scheduled.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Contextual Action Strip */}
              <div className="px-5 py-3.5 sm:px-6 bg-[#F3E5C6]/45 dark:bg-[#0B152B]/60 border-b border-[#E0CFAF] dark:border-[#243966]">
                {selectedClaim.currentStatus === 'ADDITIONAL_INFO_REQUIRED' ? (
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-2.5 text-xs text-[#142344] dark:text-[#FAF3E3]">
                      <MessageSquare className="w-4 h-4 text-[#B87300] dark:text-[#FFB020] shrink-0 mt-0.5" />
                      <div>
                        <span className="font-bold">Retailer requested more details:</span>{' '}
                        <span className="text-[#4D5F82] dark:text-[#C4CEDF]">
                          {latestInfoPrompt || 'Please share additional context or supporting photos.'}
                        </span>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setReplyModal(true);
                      }}
                      className="px-4 py-2 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold shadow-xs transition shrink-0 cursor-pointer self-start sm:self-auto"
                    >
                      Respond &amp; Upload Photos
                    </button>
                  </div>
                ) : selectedClaim.currentStatus === 'SUBMITTED' ||
                  selectedClaim.currentStatus === 'UNDER_REVIEW' ? (
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs text-[#4D5F82] dark:text-[#B8C4DC]">
                      Your claim is currently being evaluated by {selectedClaim.retailerBusinessName || 'the retailer'}.
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setModalError(null);
                        setCancelModal(true);
                      }}
                      className="px-3.5 py-1.5 rounded-full border border-rose-300 dark:border-rose-800/70 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-xs font-bold transition cursor-pointer"
                    >
                      Cancel Claim
                    </button>
                  </div>
                ) : selectedClaim.currentStatus === 'APPROVED' ||
                  selectedClaim.currentStatus === 'IN_PROGRESS' ? (
                  <div className="flex items-center justify-between gap-3 flex-wrap text-xs">
                    <span className="font-semibold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-1.5">
                      <Wrench className="w-3.5 h-3.5 text-[#FFB020]" />
                      {selectedClaim.currentStatus === 'APPROVED'
                        ? 'Warranty claim approved and queued for service.'
                        : 'Technician service is actively in progress.'}
                    </span>
                    <span className="text-[#556585] dark:text-[#98A7C4] tabular-nums">
                      {selectedClaim.serviceNotes?.length || 0} workshop update
                      {(selectedClaim.serviceNotes?.length || 0) === 1 ? '' : 's'}
                    </span>
                  </div>
                ) : selectedClaim.currentStatus === 'COMPLETED' ? (
                  <div className="flex items-center justify-between gap-3 flex-wrap">
                    <span className="text-xs font-bold text-emerald-700 dark:text-emerald-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 shrink-0" /> Service completed! Your product is ready.
                    </span>
                    {!selectedClaim.customerRating ? (
                      <button
                        type="button"
                        onClick={() => {
                          setModalError(null);
                          setFeedbackModal(true);
                        }}
                        className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold shadow-xs transition cursor-pointer"
                      >
                        <Star className="w-3.5 h-3.5 fill-current" /> Rate Service Experience
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#142344] dark:text-[#FFB020]">
                        <Star className="w-3.5 h-3.5 fill-[#FFB020] text-[#FFB020]" />
                        Rated {selectedClaim.customerRating}/5
                      </span>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-[#556585] dark:text-[#98A7C4]">
                    Current status: {getStatusLabel(selectedClaim.currentStatus)}
                  </span>
                )}
              </div>

              {/* Structured Detail Body */}
              <div className="p-5 sm:p-6 space-y-5">
                {/* Tracking Milestones + Workshop Updates */}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                  {/* Tracking Milestones Timeline */}
                  <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#0D182E]/85 border border-[#E0CFAF] dark:border-[#243966] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3] flex items-center gap-1.5">
                        <Clock className="w-3.5 h-3.5 text-[#FFB020]" /> Tracking Milestones
                      </h3>
                      <span className="text-[11px] font-semibold text-[#556585] dark:text-[#98A7C4] tabular-nums">
                        {selectedClaim.statusHistory?.length || 0} events
                      </span>
                    </div>

                    {selectedClaim.statusHistory && selectedClaim.statusHistory.length > 0 ? (
                      <div className="relative pl-5 space-y-3.5 before:content-[''] before:absolute before:left-[6px] before:top-1.5 before:bottom-1.5 before:w-0.5 before:bg-[#E0CFAF] dark:before:bg-[#243966]">
                        {selectedClaim.statusHistory.map((h, idx) => {
                          const isLatest = idx === (selectedClaim.statusHistory?.length || 1) - 1;
                          return (
                            <div key={h.id} className="relative">
                              <span
                                className={`absolute -left-5 top-1 w-3.5 h-3.5 rounded-full border-2 ${
                                  isLatest
                                    ? 'bg-[#FFB020] border-[#142344] dark:border-[#FAF3E3]'
                                    : 'bg-[#FAF3E3] dark:bg-[#101D38] border-[#142344] dark:border-[#7DA0E8]'
                                }`}
                              />
                              <div className="flex items-center justify-between gap-2 flex-wrap">
                                <span className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3]">
                                  {getStatusLabel(h.newStatus)}
                                </span>
                                <span className="text-[10px] text-[#556585] dark:text-[#8E9EB8] tabular-nums">
                                  {formatDateTime(h.changedAt)}
                                </span>
                              </div>
                              {h.note && (
                                <p className="text-xs text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5 leading-relaxed">
                                  {h.note}
                                </p>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
                        Claim submitted on {formatDateTime(selectedClaim.createdAt)}.
                      </p>
                    )}
                  </div>

                  {/* Workshop Updates, Resolution & Rating */}
                  <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#0D182E]/85 border border-[#E0CFAF] dark:border-[#243966] space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3] flex items-center gap-1.5">
                        <Wrench className="w-3.5 h-3.5 text-[#FFB020]" /> Workshop Updates &amp; Resolution
                      </h3>
                    </div>

                    {selectedClaim.resolutionNotes && (
                      <div className="p-3 rounded-xl bg-emerald-50/90 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/60 space-y-1">
                        <span className="text-[11px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 block">
                          Official Resolution Summary
                        </span>
                        <p className="text-xs sm:text-sm text-emerald-950 dark:text-emerald-100 leading-relaxed">
                          {selectedClaim.resolutionNotes}
                        </p>
                      </div>
                    )}

                    {selectedClaim.customerRating && (
                      <div className="p-3 rounded-xl bg-[#F3E5C6]/75 dark:bg-[#1B2C52] border border-[#FFB020]/50 space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[11px] font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FFB020]">
                            Your Service Rating
                          </span>
                          <div className="flex items-center gap-0.5">
                            {[1, 2, 3, 4, 5].map((s) => (
                              <Star
                                key={s}
                                className={`w-3.5 h-3.5 ${
                                  s <= (selectedClaim.customerRating || 0)
                                    ? 'fill-[#FFB020] text-[#FFB020]'
                                    : 'text-[#CBB792] dark:text-[#334E88]'
                                }`}
                              />
                            ))}
                          </div>
                        </div>
                        {selectedClaim.customerFeedback && (
                          <p className="text-xs text-[#36486B] dark:text-[#D6E4FF] italic leading-relaxed">
                            &ldquo;{selectedClaim.customerFeedback}&rdquo;
                          </p>
                        )}
                      </div>
                    )}

                    {selectedClaim.serviceNotes && selectedClaim.serviceNotes.length > 0 ? (
                      <div className="space-y-2">
                        {selectedClaim.serviceNotes.map((sn, idx) => (
                          <div
                            key={idx}
                            className="p-3 rounded-xl bg-[#FAF3E3] dark:bg-[#142344]/80 border border-[#E5D6B8] dark:border-[#243966] space-y-1"
                          >
                            <div className="text-xs font-medium text-[#142344] dark:text-[#FAF3E3] leading-relaxed">
                              {sn.note}
                            </div>
                            <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] tabular-nums">
                              {formatDateTime(sn.addedAt)}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      !selectedClaim.resolutionNotes && (
                        <div className="p-4 rounded-xl border border-dashed border-[#D6C39E] dark:border-[#263C6E] bg-[#FAF3E3]/50 dark:bg-[#101D38]/50 text-center text-xs text-[#556585] dark:text-[#98A7C4]">
                          No technician workshop notes logged yet. Updates appear here as service progresses.
                        </div>
                      )
                    )}
                  </div>
                </div>

                {/* Submission Details: Issue Description & Evidence Gallery */}
                <div className="p-4 rounded-2xl bg-white/80 dark:bg-[#0D182E]/85 border border-[#E0CFAF] dark:border-[#243966] space-y-4">
                  <div className="space-y-1.5">
                    <h3 className="text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                      Reported Issue Description
                    </h3>
                    <p className="text-sm text-[#36486B] dark:text-[#D6E4FF] leading-relaxed max-w-[70ch]">
                      {selectedClaim.issueDescription}
                    </p>
                  </div>

                  {selectedClaim.evidenceReferences && selectedClaim.evidenceReferences.length > 0 && (
                    <div className="pt-3 border-t border-[#E5D6B8] dark:border-[#243966] space-y-2">
                      <span className="text-xs font-extrabold uppercase tracking-wider text-[#4D5F82] dark:text-[#98A7C4] block">
                        Supporting Evidence ({selectedClaim.evidenceReferences.length})
                      </span>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {selectedClaim.evidenceReferences.map((ref, idx) => (
                          <button
                            key={idx}
                            type="button"
                            onClick={() =>
                              setPreviewModalImage({
                                url: ref,
                                title: `Supporting Evidence #${idx + 1} (${ref.split('/').pop() || 'image'})`,
                              })
                            }
                            className="group relative block text-left rounded-xl overflow-hidden border border-[#D6C39E] dark:border-[#263C6E] bg-[#EFE2C8] dark:bg-[#16274B] aspect-video hover:border-[#142344] dark:hover:border-[#FFB020] transition shadow-2xs cursor-pointer"
                            title="Click to view full image"
                          >
                            <img
                              src={getAccessibleImageUrl(ref)}
                              alt={`Evidence ${idx + 1}`}
                              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              onError={(e) => {
                                const target = e.target as HTMLElement;
                                target.style.display = 'none';
                                const fallback = target.nextElementSibling as HTMLElement;
                                if (fallback) fallback.style.display = 'flex';
                              }}
                            />
                            <div
                              style={{ display: 'none' }}
                              className="w-full h-full flex-col items-center justify-center p-2 text-center text-[#556585] bg-[#EFE2C8] dark:bg-[#16274B]"
                            >
                              <FileText className="w-5 h-5 mb-1" />
                              <span className="text-[10px] font-medium truncate max-w-full">
                                {ref.split('/').pop() || `Attachment ${idx + 1}`}
                              </span>
                            </div>
                            <div className="p-1.5 text-[10px] text-[#142344] dark:text-[#FAF3E3] truncate bg-[#FAF3E3]/92 dark:bg-[#0B152B]/90 absolute bottom-0 inset-x-0 flex items-center justify-between">
                              <span className="truncate">{ref.split('/').pop() || `Attachment ${idx + 1}`}</span>
                              <ZoomIn className="w-3 h-3 shrink-0 ml-1 text-[#142344] dark:text-[#FFB020]" />
                            </div>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          ) : (
            <div className="px-6 py-16 text-center space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-[#EFE2C8] dark:bg-[#16274B] text-[#142344] dark:text-[#FFB020] flex items-center justify-center mx-auto">
                <FileText className="w-6 h-6" />
              </div>
              <div className="text-base font-extrabold text-[#142344] dark:text-[#FAF3E3]">
                No Claim Selected
              </div>
              <p className="text-xs text-[#556585] dark:text-[#98A7C4] max-w-sm mx-auto">
                Choose a claim from the queue to inspect live milestones, technician notes, and actions.
              </p>
            </div>
          )}
        </section>
      </div>

      {/* Cancel Claim Modal */}
      {cancelModal && selectedClaim && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-claim-title"
          className="fixed inset-0 bg-[#080F1E]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50"
        >
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl max-w-md w-full p-5 sm:p-6 max-h-[90dvh] overflow-y-auto shadow-2xl border border-[#E0CFAF] dark:border-[#283F70] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="cancel-claim-title"
                  className="font-display text-lg font-extrabold text-[#142344] dark:text-[#FAF3E3]"
                >
                  Cancel Warranty Claim
                </h3>
                <p className="text-xs text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
                  You can withdraw Claim #{selectedClaim.id.slice(0, 8)} while it is still under initial review.
                </p>
              </div>
              <button
                type="button"
                onClick={closeCancelModal}
                aria-label="Close modal"
                className="p-1.5 rounded-full text-[#556585] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleCancelSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1.5">
                  Cancellation Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={cancelReason}
                  onChange={(e) => setCancelReason(e.target.value)}
                  placeholder="e.g. Issue resolved on its own, or submitted by mistake..."
                  className="w-full px-3.5 py-2.5 border border-[#D6C39E] dark:border-[#263C6E] bg-white dark:bg-[#0D182E] text-[#142344] dark:text-[#FAF3E3] rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-rose-500/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeCancelModal}
                  className="px-4 py-2 rounded-full border border-[#D6C39E] dark:border-[#263C6E] text-[#142344] dark:text-[#FAF3E3] text-xs font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
                >
                  Keep Claim
                </button>
                <button
                  type="submit"
                  disabled={submitting || !cancelReason.trim()}
                  className="px-5 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Cancelling...' : 'Confirm Cancellation'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Reply & Photo Upload Modal */}
      {replyModal && selectedClaim && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="reply-claim-title"
          className="fixed inset-0 bg-[#080F1E]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50"
        >
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl max-w-lg w-full p-5 sm:p-6 shadow-2xl border border-[#E0CFAF] dark:border-[#283F70] space-y-4 max-h-[90dvh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="reply-claim-title"
                  className="font-display text-lg font-extrabold text-[#142344] dark:text-[#FAF3E3]"
                >
                  Provide Requested Information
                </h3>
                <p className="text-xs text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
                  Send your response to {selectedClaim.retailerBusinessName || 'the retailer'} to resume claim review.
                </p>
              </div>
              <button
                type="button"
                onClick={closeReplyModal}
                aria-label="Close modal"
                className="p-1.5 rounded-full text-[#556585] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {latestInfoPrompt && (
              <div className="p-3 rounded-xl bg-[#F3E5C6] dark:bg-[#1B2C52] border border-[#FFB020]/50 text-xs text-[#142344] dark:text-[#FAF3E3]">
                <span className="font-bold block mb-0.5">Retailer note:</span>
                <span>{latestInfoPrompt}</span>
              </div>
            )}

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleReplySubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1.5">
                  Response Details
                </label>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Describe the requested details or clarify what happened..."
                  className="w-full px-3.5 py-2.5 border border-[#D6C39E] dark:border-[#263C6E] bg-white dark:bg-[#0D182E] text-[#142344] dark:text-[#FAF3E3] rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#142344]/25 dark:focus:ring-[#FFB020]/40"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF]">
                    Supporting Photos (Optional)
                  </label>
                  <span className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                    JPG, PNG (Max 5 MB each)
                  </span>
                </div>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setIsDragging(true);
                  }}
                  onDragLeave={() => setIsDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setIsDragging(false);
                    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                      processReplyFiles(Array.from(e.dataTransfer.files));
                    }
                  }}
                  className={`border-2 border-dashed rounded-2xl transition-all ${
                    isDragging
                      ? 'border-[#FFB020] bg-[#FFB020]/10'
                      : 'border-[#D6C39E] dark:border-[#263C6E] hover:border-[#142344] dark:hover:border-[#FFB020] bg-white/60 dark:bg-[#0D182E]/60'
                  }`}
                >
                  <input
                    ref={replyFileInputRef}
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,image/jpeg,image/png"
                    onChange={(e) => {
                      if (e.target.files && e.target.files.length > 0) {
                        processReplyFiles(Array.from(e.target.files));
                      }
                      e.target.value = '';
                    }}
                    className="hidden"
                  />

                  {replyImages.length === 0 ? (
                    <div
                      onClick={() => replyFileInputRef.current?.click()}
                      className="p-5 text-center cursor-pointer flex flex-col items-center justify-center gap-2"
                    >
                      <div className="w-10 h-10 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] flex items-center justify-center">
                        <Upload className="w-5 h-5" />
                      </div>
                      <div className="text-xs">
                        <span className="font-bold text-[#142344] dark:text-[#FFB020] hover:underline">
                          Click to upload
                        </span>{' '}
                        <span className="text-[#556585] dark:text-[#98A7C4]">or drag and drop</span>
                      </div>
                      <p className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                        Supports JPG, JPEG, and PNG
                      </p>
                    </div>
                  ) : (
                    <div className="p-3 space-y-3">
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                        {replyImages.map((img) => (
                          <div
                            key={img.id}
                            className="relative group rounded-xl overflow-hidden border border-[#D6C39E] dark:border-[#263C6E] bg-white dark:bg-[#101D38] shadow-2xs"
                          >
                            <div
                              onClick={() =>
                                setPreviewModalImage({ url: img.previewUrl, title: img.name })
                              }
                              className="aspect-video w-full overflow-hidden bg-[#EFE2C8] dark:bg-[#16274B] relative cursor-pointer"
                              title="Click to view full image"
                            >
                              <img
                                src={img.previewUrl}
                                alt={img.name}
                                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                              />
                              {img.uploading && (
                                <div className="absolute inset-0 bg-[#080F1E]/60 flex items-center justify-center">
                                  <Loader2 className="w-5 h-5 text-white animate-spin" />
                                </div>
                              )}
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleRemoveReplyImage(img.id);
                                }}
                                className="absolute top-1 right-1 p-1 rounded-full bg-[#142344]/80 text-white hover:bg-rose-600 transition cursor-pointer z-10"
                                title="Remove image"
                              >
                                <X className="w-3 h-3" />
                              </button>
                            </div>
                            <div className="p-2">
                              <div className="text-[11px] font-medium text-[#142344] dark:text-[#FAF3E3] truncate">
                                {img.name}
                              </div>
                              <div className="flex items-center justify-between text-[10px] text-[#556585] dark:text-[#98A7C4] mt-0.5">
                                <span>{img.sizeFormatted}</span>
                                {img.error ? (
                                  <span className="text-rose-600 dark:text-rose-400 font-semibold">
                                    Failed
                                  </span>
                                ) : (
                                  img.serverUrl && (
                                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-0.5">
                                      <CheckCircle2 className="w-2.5 h-2.5" /> Ready
                                    </span>
                                  )
                                )}
                              </div>
                            </div>
                          </div>
                        ))}

                        <button
                          type="button"
                          onClick={() => replyFileInputRef.current?.click()}
                          className="min-h-[100px] border-2 border-dashed border-[#D6C39E] dark:border-[#263C6E] hover:border-[#142344] dark:hover:border-[#FFB020] rounded-xl flex flex-col items-center justify-center gap-1 p-2 bg-[#FAF3E3]/70 dark:bg-[#142344]/50 text-[#142344] dark:text-[#FFB020] transition cursor-pointer text-center group"
                        >
                          <div className="w-7 h-7 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] flex items-center justify-center group-hover:scale-110 transition">
                            <Plus className="w-3.5 h-3.5" />
                          </div>
                          <span className="text-[11px] font-bold">Add More</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {replyUploadError && (
                  <div className="mt-2 p-2.5 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-xl text-xs flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0 text-rose-600 dark:text-rose-400" />
                      <span>{replyUploadError}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setReplyUploadError(null)}
                      aria-label="Dismiss upload error"
                      className="text-rose-500 hover:text-rose-700 font-bold text-xs cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[#E5D6B8] dark:border-[#243966]">
                <button
                  type="button"
                  onClick={closeReplyModal}
                  className="px-4 py-2 rounded-full border border-[#D6C39E] dark:border-[#263C6E] text-[#142344] dark:text-[#FAF3E3] text-xs font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting || replyImages.some((img) => img.uploading)}
                  className="px-5 py-2 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50 flex items-center gap-1.5"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Sending...
                    </>
                  ) : replyImages.some((img) => img.uploading) ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" /> Uploading...
                    </>
                  ) : (
                    'Send Information'
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Service Rating Modal */}
      {feedbackModal && selectedClaim && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="rate-claim-title"
          className="fixed inset-0 bg-[#080F1E]/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50"
        >
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl max-w-md w-full p-5 sm:p-6 max-h-[90dvh] overflow-y-auto shadow-2xl border border-[#E0CFAF] dark:border-[#283F70] space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3
                  id="rate-claim-title"
                  className="font-display text-lg font-extrabold text-[#142344] dark:text-[#FAF3E3]"
                >
                  Rate After-Sales Service
                </h3>
                <p className="text-xs text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
                  Your rating helps {selectedClaim.retailerBusinessName || 'the retailer'} and WarranTrack maintain service quality.
                </p>
              </div>
              <button
                type="button"
                onClick={closeFeedbackModal}
                aria-label="Close modal"
                className="p-1.5 rounded-full text-[#556585] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {modalError && (
              <div className="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleFeedbackSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-2">
                  Star Rating <span className="text-[#D97706] dark:text-[#FFB020]">*</span>
                </label>
                <div className="flex items-center gap-1.5">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= displayedRating;
                    return (
                      <button
                        type="button"
                        key={star}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(null)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        className="p-1.5 rounded-xl hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition hover:scale-110 cursor-pointer"
                      >
                        <Star
                          className={`w-6 h-6 transition-colors ${
                            active
                              ? 'fill-[#FFB020] text-[#FFB020]'
                              : 'text-[#CBB792] dark:text-[#334E88]'
                          }`}
                        />
                      </button>
                    );
                  })}
                  <span className="text-xs font-extrabold text-[#142344] dark:text-[#FAF3E3] ml-2">
                    {displayedRating === 5
                      ? 'Excellent'
                      : displayedRating === 4
                      ? 'Good'
                      : displayedRating === 3
                      ? 'Average'
                      : displayedRating === 2
                      ? 'Poor'
                      : 'Terrible'}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1.5">
                  Comments (Optional)
                </label>
                <textarea
                  rows={3}
                  value={feedbackText}
                  onChange={(e) => setFeedbackText(e.target.value)}
                  placeholder="Share feedback on turnaround time, repair quality, or communication..."
                  className="w-full px-3.5 py-2.5 border border-[#D6C39E] dark:border-[#263C6E] bg-white dark:bg-[#0D182E] text-[#142344] dark:text-[#FAF3E3] rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-[#142344]/25 dark:focus:ring-[#FFB020]/40"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={closeFeedbackModal}
                  className="px-4 py-2 rounded-full border border-[#D6C39E] dark:border-[#263C6E] text-[#142344] dark:text-[#FAF3E3] text-xs font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="px-5 py-2 rounded-full bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] text-xs font-bold shadow-xs transition cursor-pointer disabled:opacity-50"
                >
                  {submitting ? 'Submitting...' : 'Submit Rating'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Full-screen Zoomable Image Preview Modal */}
      <ImagePreviewModal
        isOpen={Boolean(previewModalImage)}
        onClose={() => setPreviewModalImage(null)}
        imageUrl={previewModalImage?.url || ''}
        title={previewModalImage?.title}
      />
    </div>
  );
};
