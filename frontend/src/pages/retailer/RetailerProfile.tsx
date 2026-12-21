import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { authApi, retailerApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { Retailer, RetailerAnalytics } from '../../types';
import { ThemeSettingsCard } from '../../components/ThemeToggle';
import { ProfileAvatarUploader } from '../../components/ProfileAvatarUploader';
import { PasswordSecurityCard } from '../../components/PasswordSecurityCard';
import { PlatformReviewCard } from '../../components/PlatformReviewCard';
import { ProfilePageSkeleton } from '../../components/Skeleton';
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  Calendar,
  Edit2,
  Save,
  X,
  Copy,
  Check,
  ShieldAlert,
  UserCheck,
  FileText,
} from 'lucide-react';

export const RetailerProfile: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const [retailer, setRetailer] = useState<Retailer | null>(null);
  const [analytics, setAnalytics] = useState<RetailerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(false);

  // Business form state
  const [formData, setFormData] = useState({
    businessName: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    description: '',
  });
  const [saving, setSaving] = useState(false);
  const [businessSuccess, setBusinessSuccess] = useState<string | null>(null);
  const [businessError, setBusinessError] = useState<string | null>(null);

  // Owner personal account form state
  const [ownerName, setOwnerName] = useState(user?.name || '');
  const [ownerPhone, setOwnerPhone] = useState(user?.phone || '');
  const [ownerSaving, setOwnerSaving] = useState(false);
  const [ownerSuccess, setOwnerSuccess] = useState<string | null>(null);
  const [ownerError, setOwnerError] = useState<string | null>(null);

  // Avatar feedback
  const [avatarFeedback, setAvatarFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Copy registration number feedback
  const [copiedReg, setCopiedReg] = useState(false);

  useEffect(() => {
    if (user) {
      setOwnerName(user.name || '');
      setOwnerPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        const [profileRes, analyticsRes] = await Promise.allSettled([
          retailerApi.getProfile(),
          retailerApi.getAnalytics(),
        ]);
        if (profileRes.status === 'fulfilled') {
          const data = profileRes.value;
          setRetailer(data);
          setFormData({
            businessName: data.businessName,
            contactEmail: data.contactEmail,
            contactPhone: data.contactPhone,
            address: data.address,
            description: data.description || '',
          });
        }
        if (analyticsRes.status === 'fulfilled') {
          setAnalytics(analyticsRes.value);
        }
      } catch (err) {
        console.error('Failed to load retailer profile', err);
      } finally {
        setLoading(false);
      }
    };
    void fetchProfile();
  }, []);

  const resetBusinessForm = () => {
    if (!retailer) return;
    setFormData({
      businessName: retailer.businessName,
      contactEmail: retailer.contactEmail,
      contactPhone: retailer.contactPhone,
      address: retailer.address,
      description: retailer.description || '',
    });
    setBusinessError(null);
    setEditing(false);
  };

  const handleUpdateBusiness = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusinessError(null);
    setBusinessSuccess(null);

    if (!formData.businessName.trim()) {
      setBusinessError('Business name cannot be empty.');
      return;
    }

    setSaving(true);
    try {
      const updated = await retailerApi.updateProfile({
        businessName: formData.businessName.trim(),
        contactEmail: formData.contactEmail.trim(),
        contactPhone: formData.contactPhone.trim(),
        address: formData.address.trim(),
        description: formData.description.trim(),
      });
      setRetailer(updated);
      setEditing(false);
      setBusinessSuccess('Business profile saved.');
      setTimeout(() => setBusinessSuccess(null), 4000);
    } catch (err: any) {
      setBusinessError(err.response?.data?.message || 'Could not update business profile. Check your entries and try again.');
    } finally {
      setSaving(false);
    }
  };

  const isOwnerDirty =
    ownerName.trim() !== (user?.name || '').trim() ||
    ownerPhone.trim() !== (user?.phone || '').trim();

  const handleUpdateOwner = async (e: React.FormEvent) => {
    e.preventDefault();
    setOwnerError(null);
    setOwnerSuccess(null);

    if (!ownerName.trim()) {
      setOwnerError('Enter the account owner name.');
      return;
    }

    try {
      setOwnerSaving(true);
      await authApi.updateProfile({ name: ownerName.trim(), phone: ownerPhone.trim() });
      await refreshUser();
      setOwnerSuccess('Account owner details saved.');
      setTimeout(() => setOwnerSuccess(null), 4000);
    } catch (err: any) {
      setOwnerError(err.response?.data?.message || 'Could not save account owner details.');
    } finally {
      setOwnerSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setAvatarFeedback(null);
    const updated = await retailerApi.uploadProfilePicture(file);
    setRetailer(updated);
    await refreshUser();
    setAvatarFeedback({ type: 'success', message: 'Store profile photo updated.' });
    setTimeout(() => setAvatarFeedback(null), 4000);
  };

  const handleAvatarRemove = async () => {
    setAvatarFeedback(null);
    const updated = await retailerApi.removeProfilePicture();
    setRetailer(updated);
    await refreshUser();
    setAvatarFeedback({ type: 'success', message: 'Store profile photo removed.' });
    setTimeout(() => setAvatarFeedback(null), 4000);
  };

  const handleCopyReg = async () => {
    if (!retailer?.registrationNumber) return;
    try {
      await navigator.clipboard.writeText(retailer.registrationNumber);
      setCopiedReg(true);
      setTimeout(() => setCopiedReg(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const formatDate = (iso?: string) => {
    if (!iso) return null;
    try {
      return new Intl.DateTimeFormat('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(iso));
    } catch {
      return null;
    }
  };

  if (loading) {
    return <ProfilePageSkeleton />;
  }

  if (!retailer) {
    return (
      <div className="max-w-3xl mx-auto p-8 rounded-3xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] text-center space-y-2">
        <Building2 className="w-10 h-10 mx-auto text-[#7E8AA4]" />
        <h2 className="font-display text-lg font-bold text-[#142344] dark:text-[#FAF3E3]">
          Retailer profile unavailable
        </h2>
        <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
          We could not find a merchant record associated with this account. Try refreshing or contact platform support.
        </p>
      </div>
    );
  }

  const partnerSince = formatDate(retailer.createdAt);
  const approvedDate = formatDate(retailer.approvedAt);
  const avatarSrc = retailer.profilePictureUrl || user?.profilePictureUrl;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#142344] dark:text-[#FAF3E3]">
            Retailer Business Profile
          </h1>
          <p className="text-sm text-[#556585] dark:text-[#98A7C4] mt-1">
            Manage your storefront logo, registered business details, and account security
          </p>
        </div>
        <button
          type="button"
          onClick={() => (editing ? resetBusinessForm() : setEditing(true))}
          className={`px-4 py-2.5 rounded-xl text-xs font-bold transition inline-flex items-center gap-1.5 cursor-pointer self-start sm:self-auto shadow-xs ${
            editing
              ? 'border border-[#D6C39E] dark:border-[#2C4375] bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52]'
              : 'bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B]'
          }`}
        >
          {editing ? (
            <>
              <X className="w-3.5 h-3.5" />
              <span>Cancel editing</span>
            </>
          ) : (
            <>
              <Edit2 className="w-3.5 h-3.5" />
              <span>Edit business profile</span>
            </>
          )}
        </button>
      </div>

      {/* Storefront Hero Identity Card */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs overflow-hidden">
        <div className="relative bg-[#142344] dark:bg-[#091122] border-b border-[#243966] px-6 py-7 sm:px-8 text-[#FAF3E3]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Store Logo + Business Identity */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0">
              <ProfileAvatarUploader
                imageUrl={avatarSrc}
                displayName={retailer.businessName}
                variant="retailer"
                onUpload={handleAvatarUpload}
                onRemove={handleAvatarRemove}
                onError={(msg) => setAvatarFeedback({ type: 'error', message: msg })}
              />

              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
                    {retailer.businessName}
                  </h2>
                  {retailer.approvalStatus === 'APPROVED' ? (
                    <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <CheckCircle2 className="w-3 h-3" /> Approved Partner
                    </span>
                  ) : retailer.approvalStatus === 'PENDING' ? (
                    <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <AlertTriangle className="w-3 h-3" /> Pending Verification
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 bg-rose-500/20 text-rose-300 border border-rose-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <ShieldAlert className="w-3 h-3" /> {retailer.approvalStatus}
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#C7D4EC]">
                  <span className="inline-flex items-center gap-1.5 max-w-full min-w-0">
                    <Mail className="w-3.5 h-3.5 text-[#FFB020] shrink-0" />
                    <span className="truncate">{retailer.contactEmail}</span>
                  </span>
                  {retailer.contactPhone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#FFB020]" />
                      <span>{retailer.contactPhone}</span>
                    </span>
                  )}
                  {partnerSince && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#FFB020]" />
                      <span>Joined {partnerSince}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Live Store Metrics */}
            {analytics && (
              <div className="flex items-center gap-2.5 self-start md:self-center shrink-0 flex-wrap">
                <Link
                  to="/retailer/products"
                  className="bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-3 rounded-2xl text-center transition min-w-[84px]"
                >
                  <div className="font-display text-lg font-extrabold text-white tabular-nums leading-none">
                    {analytics.activeProducts}
                  </div>
                  <div className="text-[11px] text-[#C7D4EC] font-medium mt-1.5">
                    Products
                  </div>
                </Link>
                <Link
                  to="/retailer/purchases"
                  className="bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-3 rounded-2xl text-center transition min-w-[84px]"
                >
                  <div className="font-display text-lg font-extrabold text-white tabular-nums leading-none">
                    {analytics.totalWarranties}
                  </div>
                  <div className="text-[11px] text-[#C7D4EC] font-medium mt-1.5">
                    Warranties
                  </div>
                </Link>
                <Link
                  to="/retailer/claims"
                  className="bg-white/10 hover:bg-white/15 border border-white/15 px-3.5 py-3 rounded-2xl text-center transition min-w-[84px]"
                >
                  <div className="font-display text-lg font-extrabold text-white tabular-nums leading-none">
                    {analytics.totalClaims}
                  </div>
                  <div className="text-[11px] text-[#C7D4EC] font-medium mt-1.5">
                    Claims
                  </div>
                </Link>
              </div>
            )}
          </div>

          {avatarFeedback && (
            <div
              role={avatarFeedback.type === 'error' ? 'alert' : 'status'}
              className={`mt-4 px-3.5 py-2.5 rounded-xl text-xs font-medium flex items-center gap-2 border ${
                avatarFeedback.type === 'success'
                  ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-200'
                  : 'bg-rose-500/15 border-rose-400/30 text-rose-200'
              }`}
            >
              {avatarFeedback.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-300" />
              ) : (
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-300" />
              )}
              <span>{avatarFeedback.message}</span>
            </div>
          )}
        </div>

        {/* Registration & Verification Strip */}
        <div className="px-6 sm:px-8 py-3 bg-[#EFE2C8]/65 dark:bg-[#142344]/60 text-xs text-[#394A6D] dark:text-[#C4CEDF] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            {approvedDate && retailer.approvalStatus === 'APPROVED' ? (
              <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Verified on {approvedDate}
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#142344] dark:text-[#FAF3E3]">
                Approval status: {retailer.approvalStatus}
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleCopyReg}
            className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#556585] dark:text-[#98A7C4] hover:text-[#142344] dark:hover:text-[#FFB020] transition cursor-pointer"
            title="Copy business registration number"
          >
            <span>Reg No: {retailer.registrationNumber}</span>
            {copiedReg ? (
              <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
            ) : (
              <Copy className="w-3.5 h-3.5" />
            )}
          </button>
        </div>
      </div>

      {/* Rejection or Suspension Notice if present */}
      {(retailer.rejectionReason || retailer.suspensionReason) && (
        <div role="alert" className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/70 flex items-start gap-3 text-xs text-rose-800 dark:text-rose-200">
          <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <div>
            <p className="font-bold">
              {retailer.approvalStatus === 'SUSPENDED' ? 'Merchant account suspended' : 'Verification notice'}
            </p>
            <p className="mt-0.5 leading-relaxed">
              {retailer.suspensionReason || retailer.rejectionReason}
            </p>
          </div>
        </div>
      )}

      {/* Store & Business Information (Full Width) */}
      <section className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 space-y-5">
        <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#E5D6B8] dark:border-[#243966]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2C4375]">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
                Store &amp; Business Information
              </h3>
              <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
                Shown on customer invoices, digital warranty certificates, and public QR checks
              </p>
            </div>
          </div>
        </div>

        {businessSuccess && (
          <div role="status" className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{businessSuccess}</span>
          </div>
        )}

        {businessError && (
          <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
            <span>{businessError}</span>
          </div>
        )}

        {editing ? (
          <form onSubmit={handleUpdateBusiness} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ret-business-name" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                  Business name
                </label>
                <input
                  id="ret-business-name"
                  type="text"
                  required
                  value={formData.businessName}
                  onChange={(e) => setFormData({ ...formData, businessName: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ret-address" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                  Store address
                </label>
                <input
                  id="ret-address"
                  type="text"
                  required
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label htmlFor="ret-contact-email" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                  Contact email
                </label>
                <input
                  id="ret-contact-email"
                  type="email"
                  required
                  value={formData.contactEmail}
                  onChange={(e) => setFormData({ ...formData, contactEmail: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
                />
              </div>
              <div>
                <label htmlFor="ret-contact-phone" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                  Contact phone
                </label>
                <input
                  id="ret-contact-phone"
                  type="tel"
                  required
                  value={formData.contactPhone}
                  onChange={(e) => setFormData({ ...formData, contactPhone: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
                />
              </div>
            </div>

            <div>
              <label htmlFor="ret-description" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Store description
              </label>
              <textarea
                id="ret-description"
                rows={3}
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                placeholder="Briefly describe your store, product specialties, or service center hours..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={resetBusinessForm}
                disabled={saving}
                className="px-4 py-2.5 border border-[#D6C39E] dark:border-[#2C4375] text-[#36486B] dark:text-[#C4CEDF] rounded-xl text-xs font-semibold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2.5 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] font-bold rounded-xl text-xs transition inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save profile</span>
                  </>
                )}
              </button>
            </div>
          </form>
        ) : (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/65 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966]">
                <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                  <span>Contact email</span>
                </div>
                <div className="text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] mt-1 break-all">
                  {retailer.contactEmail}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/65 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966]">
                <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                  <Phone className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                  <span>Contact phone</span>
                </div>
                <div className="text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] mt-1">
                  {retailer.contactPhone}
                </div>
              </div>

              <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/65 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966]">
                <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                  <span>Registered store address</span>
                </div>
                <div className="text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] mt-1 leading-snug">
                  {retailer.address}
                </div>
              </div>
            </div>

            <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/65 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966]">
              <div className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                <FileText className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                <span>About store</span>
              </div>
              {retailer.description ? (
                <p className="text-xs text-[#394A6D] dark:text-[#C4CEDF] mt-1.5 leading-relaxed">
                  {retailer.description}
                </p>
              ) : (
                <p className="text-xs text-[#7E8AA4] dark:text-[#8B9DBB] mt-1.5 italic">
                  No store description added yet. Select "Edit business profile" to introduce your business.
                </p>
              )}
            </div>
          </div>
        )}
      </section>

      {/* Paired Account Owner & Security Row (Equal Height, No Gaps) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Account Owner Details Card */}
        <section className="h-full bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#E5D6B8] dark:border-[#243966]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2C4375]">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
                  Account Owner Details
                </h3>
                <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
                  Primary login contact managing this merchant portal
                </p>
              </div>
            </div>
            {isOwnerDirty && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 shrink-0">
                Unsaved changes
              </span>
            )}
          </div>

          {ownerSuccess && (
            <div role="status" className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{ownerSuccess}</span>
            </div>
          )}

          {ownerError && (
            <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{ownerError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateOwner} className="flex-1 flex flex-col gap-4">
            <div>
              <label htmlFor="ret-owner-name" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Owner full name
              </label>
              <input
                id="ret-owner-name"
                type="text"
                required
                value={ownerName}
                onChange={(e) => setOwnerName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
              />
            </div>

            <div>
              <label htmlFor="ret-owner-email" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Login email
              </label>
              <div className="relative">
                <input
                  id="ret-owner-email"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#E0CFAF] dark:border-[#243966] text-sm"
                />
                <Mail className="w-4 h-4 text-[#7E8AA4] absolute left-3 top-3 pointer-events-none" />
              </div>
              <p className="text-[11px] text-[#556585] dark:text-[#98A7C4] mt-1">
                Used to sign in to your retailer dashboard.
              </p>
            </div>

            <div>
              <label htmlFor="ret-owner-phone" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Direct phone
              </label>
              <div className="relative">
                <input
                  id="ret-owner-phone"
                  type="tel"
                  value={ownerPhone}
                  onChange={(e) => setOwnerPhone(e.target.value)}
                  placeholder="+1 (555) 000-0000"
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#2E467A] text-sm"
                />
                <Phone className="w-4 h-4 text-[#7E8AA4] absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div className="mt-auto pt-2 flex justify-end">
              <button
                type="submit"
                disabled={ownerSaving || !isOwnerDirty}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] font-bold rounded-xl text-xs transition inline-flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {ownerSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save owner details</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Password & Security Card */}
        <PasswordSecurityCard />
      </div>

      {/* Platform Review & Rating */}
      <PlatformReviewCard />

      {/* Appearance & Theme */}
      <ThemeSettingsCard />
    </div>
  );
};
