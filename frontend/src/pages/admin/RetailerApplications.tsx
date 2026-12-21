import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { adminApi } from '../../api';
import { Retailer, ApprovalStatus } from '../../types';
import {
  RefreshCw,
  Store,
  ArrowUpRight,
  X,
  Mail,
  Phone,
  MapPin,
  FileText,
  Calendar,
  User as UserIcon,
  Building2,
  Copy,
  Check,
  ShieldAlert,
  CheckCircle2,
} from 'lucide-react';
import { TableSkeleton, Skeleton } from '../../components/Skeleton';
import { ImagePreviewModal } from '../../components/ImagePreviewModal';
import { NavyBannerDecor } from '../../components/GeometricDecor';
import { getAccessibleImageUrl } from '../../utils/imageUrl';

const getInitials = (name: string) => {
  const cleaned = name.trim();
  if (!cleaned) return 'R';
  const parts = cleaned.split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return parts[0].slice(0, 2).toUpperCase();
};

const formatDateTime = (iso?: string) => {
  if (!iso) return '—';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
};

export const RetailerApplications: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const currentStatus = (searchParams.get('status') as ApprovalStatus) || undefined;

  const [retailers, setRetailers] = useState<Retailer[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedRetailer, setSelectedRetailer] = useState<Retailer | null>(null);
  const [actionType, setActionType] = useState<ApprovalStatus | null>(null);
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Centered details modal state
  const [panelRetailer, setPanelRetailer] = useState<Retailer | null>(null);
  const [panelLoading, setPanelLoading] = useState(false);
  const [copiedReg, setCopiedReg] = useState(false);
  const [brokenAvatarIds, setBrokenAvatarIds] = useState<Record<string, boolean>>({});
  const [previewImage, setPreviewImage] = useState<{ url: string; title: string } | null>(null);

  const fetchRetailers = async () => {
    try {
      setLoading(true);
      const res = await adminApi.getRetailers(currentStatus);
      setRetailers(res.content);
    } catch (err) {
      console.error('Failed to load retailers', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchRetailers();
    const onRefresh = () => void fetchRetailers();
    window.addEventListener('warrantrack:refresh', onRefresh);
    return () => window.removeEventListener('warrantrack:refresh', onRefresh);
  }, [currentStatus]);

  // Close details dialog on Escape key and lock background scroll while open
  useEffect(() => {
    if (!panelRetailer) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !previewImage && !actionType) {
        setPanelRetailer(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [panelRetailer, previewImage, actionType]);

  const openDetailsPanel = async (retailer: Retailer) => {
    setPanelRetailer(retailer);
    setCopiedReg(false);
    setPanelLoading(true);
    try {
      const fresh = await adminApi.getRetailerById(retailer.id);
      setPanelRetailer(fresh);
    } catch (err) {
      console.error('Failed to refresh retailer details', err);
    } finally {
      setPanelLoading(false);
    }
  };

  const handleStatusSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedRetailer || !actionType) return;
    setSubmitting(true);
    try {
      const updated = await adminApi.updateRetailerStatus(selectedRetailer.id, actionType, reason);
      if (panelRetailer && panelRetailer.id === selectedRetailer.id) {
        setPanelRetailer({ ...panelRetailer, ...updated });
      }
      setSelectedRetailer(null);
      setActionType(null);
      setReason('');
      void fetchRetailers();
    } catch (err: any) {
      alert(err.response?.data?.message || 'Failed to update retailer status.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCopyReg = async (regNo: string) => {
    try {
      await navigator.clipboard.writeText(regNo);
      setCopiedReg(true);
      setTimeout(() => setCopiedReg(false), 2000);
    } catch {
      // Ignore clipboard errors
    }
  };

  const getStatusBadge = (status: ApprovalStatus, onDark = false) => {
    const base =
      'inline-flex items-center justify-center whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold leading-none';
    switch (status) {
      case 'APPROVED':
        return (
          <span
            className={`${base} ${
              onDark
                ? 'bg-emerald-500/20 text-emerald-300 border-emerald-400/35'
                : 'bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border-emerald-300/70 dark:border-emerald-800/60'
            }`}
          >
            Approved
          </span>
        );
      case 'PENDING':
        return (
          <span
            className={`${base} ${
              onDark
                ? 'bg-[#FFB020]/20 text-[#FFD070] border-[#FFB020]/40'
                : 'bg-[#FEF4DA] dark:bg-amber-950/60 text-[#8F5800] dark:text-[#FFB020] border-[#FAD37A] dark:border-amber-800/60'
            }`}
          >
            Pending Review
          </span>
        );
      case 'REJECTED':
        return (
          <span
            className={`${base} ${
              onDark
                ? 'bg-rose-500/20 text-rose-200 border-rose-400/35'
                : 'bg-rose-100/90 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border-rose-300/70 dark:border-rose-800/60'
            }`}
          >
            Rejected
          </span>
        );
      case 'SUSPENDED':
        return (
          <span
            className={`${base} ${
              onDark
                ? 'bg-white/15 text-[#D2DCEB] border-white/25'
                : 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] border-[#D6C39E] dark:border-[#2C4375]'
            }`}
          >
            Suspended
          </span>
        );
    }
  };

  const renderStatusActions = (r: Retailer) => (
    <>
      {r.approvalStatus === 'PENDING' && (
        <>
          <button
            type="button"
            onClick={() => {
              setSelectedRetailer(r);
              setActionType('APPROVED');
            }}
            className="px-2.5 sm:px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold transition cursor-pointer shadow-2xs"
          >
            Approve
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedRetailer(r);
              setActionType('REJECTED');
            }}
            className="px-2.5 sm:px-3 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-full text-xs font-bold transition cursor-pointer shadow-2xs"
          >
            Reject
          </button>
        </>
      )}
      {r.approvalStatus === 'APPROVED' && (
        <button
          type="button"
          onClick={() => {
            setSelectedRetailer(r);
            setActionType('SUSPENDED');
          }}
          className="px-2.5 sm:px-3 py-1.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] rounded-full text-xs font-bold transition cursor-pointer shadow-2xs"
        >
          Suspend
        </button>
      )}
      {r.approvalStatus === 'SUSPENDED' && (
        <button
          type="button"
          onClick={() => {
            setSelectedRetailer(r);
            setActionType('APPROVED');
          }}
          className="px-2.5 sm:px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-bold transition cursor-pointer shadow-2xs"
        >
          Reactivate
        </button>
      )}
    </>
  );

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
            Retailer Partner Management
          </h1>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
            Approve new business applications or manage existing retailer access
          </p>
        </div>
        <button
          type="button"
          onClick={fetchRetailers}
          className="inline-flex items-center gap-2 px-4 py-2 border border-[#E0CFAF] dark:border-[#263C6E] bg-[#FAF3E3] dark:bg-[#101D38] rounded-full hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] text-xs font-bold self-start transition cursor-pointer shadow-2xs"
          title="Refresh retailer list"
          aria-label="Refresh retailer list"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh</span>
        </button>
      </div>

      {/* Filter Pill Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E0CFAF] dark:border-[#243966] pb-3.5">
        {[
          { label: 'All Retailers', value: '' },
          { label: 'Pending Review', value: 'PENDING' },
          { label: 'Approved', value: 'APPROVED' },
          { label: 'Rejected', value: 'REJECTED' },
          { label: 'Suspended', value: 'SUSPENDED' },
        ].map((tab) => {
          const isActive = (currentStatus || '') === tab.value;
          return (
            <button
              key={tab.label}
              type="button"
              onClick={() => {
                if (tab.value) {
                  setSearchParams({ status: tab.value });
                } else {
                  setSearchParams({});
                }
              }}
              className={`px-4 py-1.5 rounded-full text-xs font-bold transition cursor-pointer ${
                isActive
                  ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#0B152B] shadow-xs'
                  : 'bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] text-[#36486B] dark:text-[#B8C4DC] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] hover:text-[#142344] dark:hover:text-[#FAF3E3]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {/* Essential-Details Table */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={4} label="Loading retailer registrations" />
        ) : retailers.length === 0 ? (
          <div className="p-12 text-center space-y-2">
            <div className="w-12 h-12 rounded-2xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#556585] dark:text-[#FFB020] flex items-center justify-center mx-auto border border-[#DFCFAE] dark:border-[#2C4375]">
              <Store className="w-6 h-6" />
            </div>
            <p className="font-display text-sm font-bold text-[#142344] dark:text-[#FAF3E3]">
              No retailers found
            </p>
            <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
              No retailer partners match the selected status filter.
            </p>
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left text-sm text-[#36486B] dark:text-[#C4CEDF]">
              <thead className="bg-[#EFE2C8]/90 dark:bg-[#16274B] text-[11px] font-bold uppercase tracking-[0.08em] text-[#36486B] dark:text-[#C4CEDF] border-b border-[#E0CFAF] dark:border-[#243966]">
                <tr>
                  <th className="w-auto px-3 sm:px-4 lg:px-5 py-3.5">Retailer</th>
                  <th className="hidden md:table-cell md:w-[26%] lg:w-[25%] px-3 lg:px-5 py-3.5">Contact</th>
                  <th className="hidden sm:table-cell sm:w-[23%] md:w-[19%] lg:w-[18%] px-3 lg:px-4 py-3.5">Status</th>
                  <th className="hidden sm:table-cell sm:w-[28%] md:w-[21%] lg:w-[20%] px-3 lg:px-4 py-3.5 text-right">Actions</th>
                  <th className="w-10 sm:w-12 pr-3 sm:pr-5 py-3.5" aria-label="Open details" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBC0] dark:divide-[#243966]">
                {retailers.map((r) => {
                  const isPanelActive = panelRetailer?.id === r.id;
                  const showAvatar = Boolean(r.profilePictureUrl) && !brokenAvatarIds[r.id];

                  return (
                    <tr
                      key={r.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => void openDetailsPanel(r)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          void openDetailsPanel(r);
                        }
                      }}
                      aria-label={`View complete details for ${r.businessName}`}
                      className={`group cursor-pointer transition-colors focus:outline-none focus-visible:bg-[#F3E5C6] dark:focus-visible:bg-[#1B2D56] ${
                        isPanelActive
                          ? 'bg-[#F3E5C6] dark:bg-[#1B2D56]'
                          : 'hover:bg-[#F3E5C6]/65 dark:hover:bg-[#16274B]/55'
                      }`}
                    >
                      <td className="px-3 sm:px-4 lg:px-5 py-3.5 sm:py-4 align-middle">
                        <div className="flex items-start sm:items-center gap-2.5 sm:gap-3 min-w-0">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl bg-[#142344] dark:bg-[#1B2C52] border border-[#243966] flex items-center justify-center text-[#FFB020] font-display font-bold text-xs shrink-0 overflow-hidden shadow-2xs">
                            {showAvatar ? (
                              <img
                                src={getAccessibleImageUrl(r.profilePictureUrl)}
                                alt={r.businessName}
                                onError={() =>
                                  setBrokenAvatarIds((prev) => ({ ...prev, [r.id]: true }))
                                }
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span>{getInitials(r.businessName)}</span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <div className="font-display font-bold text-[#142344] dark:text-[#FAF3E3] group-hover:text-[#142344] dark:group-hover:text-[#FFB020] transition-colors truncate">
                              {r.businessName}
                            </div>
                            <div className="md:hidden text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] truncate mt-0.5">
                              {r.contactEmail}
                            </div>
                            <div className="sm:hidden mt-1.5 flex flex-wrap items-center gap-1.5">
                              {getStatusBadge(r.approvalStatus)}
                            </div>
                            {r.approvalStatus !== 'REJECTED' && (
                              <div
                                className="sm:hidden mt-2 flex flex-wrap items-center gap-1.5"
                                onClick={(e) => e.stopPropagation()}
                                onKeyDown={(e) => e.stopPropagation()}
                              >
                                {renderStatusActions(r)}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>

                      <td className="hidden md:table-cell px-3 lg:px-5 py-4 align-middle text-xs font-medium text-[#394A6D] dark:text-[#C4CEDF]">
                        <span className="block truncate" title={r.contactEmail}>
                          {r.contactEmail}
                        </span>
                      </td>

                      <td className="hidden sm:table-cell px-3 lg:px-4 py-4 align-middle">
                        {getStatusBadge(r.approvalStatus)}
                      </td>

                      <td
                        className="hidden sm:table-cell px-3 lg:px-4 py-4 align-middle text-right"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <div className="flex flex-wrap items-center justify-end gap-1.5">
                          {r.approvalStatus === 'REJECTED' ? (
                            <span className="text-xs text-[#7E8AA4] dark:text-[#6679A3]">—</span>
                          ) : (
                            renderStatusActions(r)
                          )}
                        </div>
                      </td>

                      <td className="w-10 sm:w-12 pr-3 sm:pr-5 py-4 align-middle text-right">
                        <span
                          aria-hidden="true"
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition-all ${
                            isPanelActive
                              ? 'bg-[#FFB020] text-[#142344]'
                              : 'text-[#7E8AA4] dark:text-[#6679A3] group-hover:bg-[#FFB020] group-hover:text-[#142344]'
                          }`}
                        >
                          <ArrowUpRight className="w-4 h-4" />
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Centered Retailer Details Dialog (Linen / Deep Navy / Amber Template) */}
      {panelRetailer && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#080F1E]/70 backdrop-blur-xs"
          onClick={() => setPanelRetailer(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${panelRetailer.businessName} complete details`}
            className="relative w-full max-w-xl max-h-[88dvh] bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] shadow-[0_24px_60px_-20px_rgba(20,35,68,0.45)] border border-[#E0CFAF] dark:border-[#2A4172] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Deep Navy Branded Header with Profile Picture */}
            <div className="relative bg-[#142344] dark:bg-[#091122] px-6 py-6 border-b border-[#243966] text-[#FAF3E3] shrink-0 overflow-hidden">
              <NavyBannerDecor />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  {panelRetailer.profilePictureUrl && !brokenAvatarIds[panelRetailer.id] ? (
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewImage({
                          url: panelRetailer.profilePictureUrl!,
                          title: `${panelRetailer.businessName} — Profile Picture`,
                        })
                      }
                      className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl ring-2 ring-[#FFB020]/70 overflow-hidden shrink-0 cursor-pointer hover:opacity-90 transition shadow-lg bg-[#1D315C]"
                      title="View full profile picture"
                    >
                      <img
                        src={getAccessibleImageUrl(panelRetailer.profilePictureUrl)}
                        alt={panelRetailer.businessName}
                        onError={() =>
                          setBrokenAvatarIds((prev) => ({ ...prev, [panelRetailer.id]: true }))
                        }
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ) : (
                    <div className="w-16 h-16 sm:w-[72px] sm:h-[72px] rounded-2xl bg-[#1D315C] ring-2 ring-[#FFB020]/45 flex flex-col items-center justify-center text-[#FFB020] shrink-0 shadow-lg">
                      <Building2 className="w-6 h-6" />
                      <span className="font-display text-[10px] font-bold text-[#FAF3E3]/85 mt-0.5">
                        {getInitials(panelRetailer.businessName)}
                      </span>
                    </div>
                  )}

                  <div className="min-w-0 space-y-1.5">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight leading-tight truncate">
                      {panelRetailer.businessName}
                    </h2>
                    <div className="flex items-center gap-2 flex-wrap">
                      {getStatusBadge(panelRetailer.approvalStatus, true)}
                      <button
                        type="button"
                        onClick={() => void handleCopyReg(panelRetailer.registrationNumber)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#C7D4EC] hover:text-[#FFB020] transition cursor-pointer bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15"
                        title="Copy registration number"
                      >
                        <span>Reg: {panelRetailer.registrationNumber}</span>
                        {copiedReg ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3" />
                        )}
                      </button>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setPanelRetailer(null)}
                  className="p-2 rounded-full text-[#C7D4EC] hover:text-[#142344] hover:bg-[#FFB020] bg-white/10 border border-white/15 transition cursor-pointer shrink-0"
                  aria-label="Close retailer details"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              {/* Rejection / Suspension Notice */}
              {(panelRetailer.rejectionReason || panelRetailer.suspensionReason) && (
                <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/45 border border-rose-300 dark:border-rose-800/70 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
                  <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <div>
                    <div className="font-display font-bold">
                      {panelRetailer.approvalStatus === 'SUSPENDED' ? 'Suspension reason' : 'Rejection reason'}
                    </div>
                    <p className="mt-0.5 leading-relaxed">
                      {panelRetailer.suspensionReason || panelRetailer.rejectionReason}
                    </p>
                  </div>
                </div>
              )}

              {/* Business Information */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Business Information</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                      <span>Contact email</span>
                    </div>
                    <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] break-all mt-1">
                      {panelRetailer.contactEmail}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                      <span>Contact phone</span>
                    </div>
                    <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] mt-1">
                      {panelRetailer.contactPhone || '—'}
                    </div>
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                  <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                    <span>Registered store address</span>
                  </div>
                  <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] mt-1 leading-relaxed">
                    {panelRetailer.address || '—'}
                  </div>
                </div>

                <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                  <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                    <FileText className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                    <span>About store</span>
                  </div>
                  <p className="text-xs text-[#394A6D] dark:text-[#C4CEDF] mt-1 leading-relaxed">
                    {panelRetailer.description || 'No business description provided.'}
                  </p>
                </div>
              </section>

              {/* Account Representative */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Account Representative</span>
                </h3>
                {panelLoading && !panelRetailer.ownerName ? (
                  <div className="rounded-2xl border border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/70 dark:bg-[#142344]/65 p-4 space-y-2.5">
                    <Skeleton className="w-1/2 h-4 rounded" />
                    <Skeleton className="w-2/3 h-3.5 rounded" />
                  </div>
                ) : (
                  <div className="rounded-2xl border border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/70 dark:bg-[#142344]/65 p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#556585] dark:text-[#98A7C4] inline-flex items-center gap-1.5">
                        <UserIcon className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" /> Representative
                      </span>
                      <span className="font-bold text-[#142344] dark:text-[#FAF3E3] text-right">
                        {panelRetailer.ownerName || '—'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#556585] dark:text-[#98A7C4]">Login email</span>
                      <span className="font-bold text-[#142344] dark:text-[#FAF3E3] text-right break-all">
                        {panelRetailer.ownerEmail || '—'}
                      </span>
                    </div>
                    {panelRetailer.ownerPhone && (
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-[#556585] dark:text-[#98A7C4]">Direct phone</span>
                        <span className="font-bold text-[#142344] dark:text-[#FAF3E3]">
                          {panelRetailer.ownerPhone}
                        </span>
                      </div>
                    )}
                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E0CFAF] dark:border-[#243966]">
                      <span className="text-[#556585] dark:text-[#98A7C4]">Retailer ID</span>
                      <span className="font-mono text-[11px] text-[#394A6D] dark:text-[#B8C4DC]">
                        {panelRetailer.id}
                      </span>
                    </div>
                  </div>
                )}
              </section>

              {/* Verification & Timeline */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Verification &amp; Timeline</span>
                </h3>
                <div className="rounded-2xl border border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/70 dark:bg-[#142344]/65 p-4 space-y-2.5 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[#556585] dark:text-[#98A7C4] inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" /> Registered
                    </span>
                    <span className="font-semibold text-[#142344] dark:text-[#FAF3E3]">
                      {formatDateTime(panelRetailer.createdAt)}
                    </span>
                  </div>
                  {panelRetailer.updatedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#556585] dark:text-[#98A7C4]">Last updated</span>
                      <span className="font-semibold text-[#142344] dark:text-[#FAF3E3]">
                        {formatDateTime(panelRetailer.updatedAt)}
                      </span>
                    </div>
                  )}
                  {panelRetailer.approvedAt && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#556585] dark:text-[#98A7C4] inline-flex items-center gap-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" /> Approved on
                      </span>
                      <span className="font-semibold text-[#142344] dark:text-[#FAF3E3]">
                        {formatDateTime(panelRetailer.approvedAt)}
                      </span>
                    </div>
                  )}
                  {panelRetailer.approvedBy && (
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[#556585] dark:text-[#98A7C4]">Approved by</span>
                      <span className="font-semibold text-[#142344] dark:text-[#FAF3E3] break-all text-right">
                        {panelRetailer.approvedBy}
                      </span>
                    </div>
                  )}
                </div>
              </section>
            </div>

            {/* Sticky Footer */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#E0CFAF] dark:border-[#243966] bg-[#EFE2C8]/85 dark:bg-[#16274B] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setPanelRetailer(null)}
                className="px-4 py-2 border border-[#D6C39E] dark:border-[#2C4375] bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] rounded-full text-xs font-bold hover:bg-[#E7D5AE] dark:hover:bg-[#1B2C52] transition cursor-pointer"
              >
                Close
              </button>
              <div className="flex flex-wrap items-center gap-2">
                {renderStatusActions(panelRetailer)}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Full-size Image Preview Modal */}
      <ImagePreviewModal
        isOpen={Boolean(previewImage)}
        onClose={() => setPreviewImage(null)}
        imageUrl={previewImage?.url || ''}
        imageAlt={previewImage?.title || 'Preview'}
        title={previewImage?.title}
      />

      {/* Modal for Decision / Status Change */}
      {selectedRetailer && actionType && (
        <div className="fixed inset-0 bg-[#080F1E]/75 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 z-50">
          <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl max-w-md w-full p-5 sm:p-6 max-h-[90dvh] overflow-y-auto shadow-2xl border border-[#E0CFAF] dark:border-[#2A4172] space-y-4 animate-in fade-in zoom-in-95 duration-150">
            <h3 className="font-display text-lg font-extrabold text-[#142344] dark:text-[#FAF3E3]">
              Confirm Retailer {actionType === 'APPROVED' ? 'Approval' : actionType === 'REJECTED' ? 'Rejection' : 'Suspension'}
            </h3>
            <p className="text-sm text-[#394A6D] dark:text-[#C4CEDF] leading-relaxed">
              Are you sure you want to change the status of{' '}
              <strong className="text-[#142344] dark:text-[#FAF3E3]">{selectedRetailer.businessName}</strong> to{' '}
              <span className="font-bold text-[#142344] dark:text-[#FFB020]">{actionType}</span>?
            </p>

            {(actionType === 'REJECTED' || actionType === 'SUSPENDED') && (
              <div>
                <label className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                  Reason <span className="text-rose-500">*</span>
                </label>
                <textarea
                  required
                  rows={3}
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Provide an explanation that will be recorded in the audit trail..."
                  className="w-full px-3.5 py-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-xl text-sm"
                />
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedRetailer(null);
                  setActionType(null);
                  setReason('');
                }}
                className="px-4 py-2 border border-[#D6C39E] dark:border-[#2C4375] text-[#36486B] dark:text-[#C4CEDF] rounded-full text-xs font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStatusSubmit}
                disabled={submitting || ((actionType === 'REJECTED' || actionType === 'SUSPENDED') && !reason.trim())}
                className="px-5 py-2 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] rounded-full text-xs font-bold transition disabled:opacity-50 cursor-pointer shadow-xs"
              >
                {submitting ? 'Updating...' : 'Confirm Status Change'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
