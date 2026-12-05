import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi, warrantyApi, claimApi, customerLinkingApi } from '../../api';
import { SecondaryEmailRecord } from '../../types';
import { ThemeSettingsCard } from '../../components/ThemeToggle';
import { ProfileAvatarUploader } from '../../components/ProfileAvatarUploader';
import { PasswordSecurityCard } from '../../components/PasswordSecurityCard';
import { SriLankaPhoneInput } from '../../components/SriLankaPhoneInput';
import { validateSriLankaPhone, formatSriLankaPhone } from '../../utils/phoneValidation';

import { PlatformReviewCard } from '../../components/PlatformReviewCard';

import { SriLankaPhoneInput } from '../../components/SriLankaPhoneInput';
import { validateSriLankaPhone, formatSriLankaPhone } from '../../utils/phoneValidation';

import {
  Mail,
  Phone,
  ShieldCheck,
  Calendar,
  CheckCircle2,
  AlertCircle,
  Save,
  ShieldAlert,
  UserCheck,
  PauseCircle,
  Link2,
  Copy,
  Check,
  RotateCcw,
  ChevronRight,
} from 'lucide-react';

export const CustomerProfile: React.FC = () => {
  const { user, refreshUser, logout } = useAuth();
  const [profileSaving, setProfileSaving] = useState(false);

  // Avatar feedback
  const [avatarFeedback, setAvatarFeedback] = useState<{
    type: 'success' | 'error';
    message: string;
  } | null>(null);

  // Copy Account ID feedback
  const [copiedId, setCopiedId] = useState(false);

  // Deactivate Account State
  const [deactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [deactivateReason, setDeactivateReason] = useState('');
  const [deactivating, setDeactivating] = useState(false);
  const [deactivateError, setDeactivateError] = useState<string | null>(null);

  // Edit Profile Form State
  const [name, setName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [profileSuccess, setProfileSuccess] = useState<string | null>(null);
  const [profileError, setProfileError] = useState<string | null>(null);

  // Quick stats & linked emails
  const [warrantyCount, setWarrantyCount] = useState<number | null>(null);
  const [claimsCount, setClaimsCount] = useState<number | null>(null);
  const [secondaryEmails, setSecondaryEmails] = useState<SecondaryEmailRecord[]>([]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
    }
  }, [user]);

  useEffect(() => {
    const fetchProfileData = async () => {
      const [wRes, cRes, sRes] = await Promise.allSettled([
        warrantyApi.getCustomerWarranties(0, 1),
        claimApi.getCustomerClaims(0, 1),
        customerLinkingApi.getSecondaryEmails(),
      ]);
      if (wRes.status === 'fulfilled') {
        setWarrantyCount(wRes.value.totalElements);
      }
      if (cRes.status === 'fulfilled') {
        setClaimsCount(cRes.value.totalElements);
      }
      if (sRes.status === 'fulfilled') {
        setSecondaryEmails(sRes.value || []);
      }
    };
    void fetchProfileData();
  }, []);

  const isDirty =
    name.trim() !== (user?.name || '').trim() ||
    phone.trim() !== (user?.phone || '').trim();

  const handleResetProfile = () => {
    setName(user?.name || '');
    setPhone(user?.phone || '');
    setProfileError(null);
    setProfileSuccess(null);
  };

  const handleUpdateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileError(null);
    setProfileSuccess(null);

    if (!name.trim()) {
      setProfileError('Enter your full name before saving.');
      return;
    }

    const phoneErr = validateSriLankaPhone(phone);
    if (phoneErr) {
      setProfileError(phoneErr);
      return;
    }

    try {
      setProfileSaving(true);
      const formattedPhone = phone.trim() ? formatSriLankaPhone(phone) : '';
      if (formattedPhone !== phone) setPhone(formattedPhone);
      await authApi.updateProfile({ name: name.trim(), phone: formattedPhone });
      await refreshUser();
      setProfileSuccess('Profile changes saved.');
      setTimeout(() => setProfileSuccess(null), 4000);
    } catch (err: any) {
      setProfileError(err.response?.data?.message || 'Could not save profile changes. Try again.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    setAvatarFeedback(null);
    await authApi.uploadProfilePicture(file);
    await refreshUser();
    setAvatarFeedback({ type: 'success', message: 'Profile photo updated.' });
    setTimeout(() => setAvatarFeedback(null), 4000);
  };

  const handleAvatarRemove = async () => {
    setAvatarFeedback(null);
    await authApi.removeProfilePicture();
    await refreshUser();
    setAvatarFeedback({ type: 'success', message: 'Profile photo removed.' });
    setTimeout(() => setAvatarFeedback(null), 4000);
  };

  const handleCopyAccountId = async () => {
    if (!user?.id) return;
    try {
      await navigator.clipboard.writeText(user.id);
      setCopiedId(true);
      setTimeout(() => setCopiedId(false), 2000);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDeactivateAccount = async () => {
    try {
      setDeactivating(true);
      setDeactivateError(null);
      await authApi.deactivateAccount(deactivateReason.trim() || undefined);
      logout();
      window.location.href = '/login?deactivated=true';
    } catch (err: any) {
      setDeactivateError(err.response?.data?.message || 'Could not deactivate account. Try again.');
      setDeactivating(false);
    }
  };

  const memberSince = user?.createdAt
    ? new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric' }).format(new Date(user.createdAt))
    : null;

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#142344] dark:text-[#FAF3E3]">
          Profile &amp; Account Settings
        </h1>
        <p className="text-sm text-[#556585] dark:text-[#98A7C4] mt-1">
          Manage your profile photo, contact details, linked emails, and login security
        </p>
      </div>

      {/* Hero Identity Card */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs overflow-hidden">
        <div className="relative bg-[#142344] dark:bg-[#091122] border-b border-[#243966] px-6 py-7 sm:px-8 text-[#FAF3E3]">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            {/* Avatar + Identity */}
            <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 min-w-0">
              <ProfileAvatarUploader
                imageUrl={user?.profilePictureUrl}
                displayName={user?.name || 'Customer'}
                variant="customer"
                onUpload={handleAvatarUpload}
                onRemove={handleAvatarRemove}
                onError={(msg) => setAvatarFeedback({ type: 'error', message: msg })}
              />

              <div className="min-w-0 space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <h2 className="font-display text-xl sm:text-2xl font-extrabold text-white tracking-tight truncate">
                    {user?.name}
                  </h2>
                  {user?.emailVerified && (
                    <span className="inline-flex items-center gap-1 bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <UserCheck className="w-3 h-3" /> Verified Customer
                    </span>
                  )}
                  {user?.accountStatus === 'SUSPENDED' ? (
                    <span className="inline-flex items-center gap-1 bg-rose-500/20 text-rose-300 border border-rose-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <ShieldAlert className="w-3 h-3" /> Suspended
                    </span>
                  ) : user?.accountStatus === 'INACTIVE' || user?.accountStatus === 'DEACTIVATED' ? (
                    <span className="inline-flex items-center gap-1 bg-amber-500/20 text-amber-300 border border-amber-400/30 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <PauseCircle className="w-3 h-3" /> Inactive
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1.5 bg-white/10 text-[#FAF3E3] border border-white/15 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" /> Active
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-[#C7D4EC]">
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="w-3.5 h-3.5 text-[#FFB020]" />
                    <span className="truncate">{user?.email}</span>
                  </span>
                  {user?.phone && (
                    <span className="inline-flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-[#FFB020]" />
                      <span>{user.phone}</span>
                    </span>
                  )}
                  {memberSince && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#FFB020]" />
                      <span>Member since {memberSince}</span>
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Quick Account Metrics */}
            <div className="flex items-center gap-3 self-start md:self-center shrink-0">
              <Link
                to="/customer/warranties"
                className="bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-3 rounded-2xl text-center transition min-w-[96px]"
              >
                <div className="font-display text-xl font-extrabold text-white tabular-nums leading-none">
                  {warrantyCount !== null ? warrantyCount : '—'}
                </div>
                <div className="text-[11px] text-[#C7D4EC] font-medium mt-1.5">
                  Warranties
                </div>
              </Link>
              <Link
                to="/customer/claims"
                className="bg-white/10 hover:bg-white/15 border border-white/15 px-4 py-3 rounded-2xl text-center transition min-w-[96px]"
              >
                <div className="font-display text-xl font-extrabold text-white tabular-nums leading-none">
                  {claimsCount !== null ? claimsCount : '—'}
                </div>
                <div className="text-[11px] text-[#C7D4EC] font-medium mt-1.5">
                  Claims
                </div>
              </Link>
            </div>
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

        {/* Status Bar */}
        <div className="px-6 sm:px-8 py-3 bg-[#EFE2C8]/65 dark:bg-[#142344]/60 text-xs text-[#394A6D] dark:text-[#C4CEDF] flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-3 flex-wrap">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {user?.emailVerified ? 'Email verified' : 'Verification pending'}
            </span>
            <span className="text-[#CBB792] dark:text-[#2C4375]">|</span>
            <span>
              Status: <strong className="text-[#142344] dark:text-[#FAF3E3] font-semibold">{user?.accountStatus || 'ACTIVE'}</strong>
            </span>
          </div>

          {user?.id && (
            <button
              type="button"
              onClick={handleCopyAccountId}
              className="inline-flex items-center gap-1.5 text-[11px] font-mono text-[#556585] dark:text-[#98A7C4] hover:text-[#142344] dark:hover:text-[#FFB020] transition cursor-pointer"
              title="Copy account ID"
            >
              <span>ID: {user.id}</span>
              {copiedId ? (
                <Check className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <Copy className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Paired Personal Information & Security Row (Equal Height, No Gaps) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
        {/* Personal Information Form */}
        <section className="h-full bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 flex flex-col gap-5">
          <div className="flex items-center justify-between gap-3 pb-3.5 border-b border-[#E5D6B8] dark:border-[#243966]">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2C4375]">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
                  Personal Information
                </h3>
                <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
                  Keep your name and phone number current for service updates
                </p>
              </div>
            </div>
            {isDirty && (
              <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-300 dark:border-amber-800 shrink-0">
                Unsaved changes
              </span>
            )}
          </div>

          {profileSuccess && (
            <div role="status" className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>{profileSuccess}</span>
            </div>
          )}

          {profileError && (
            <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
              <span>{profileError}</span>
            </div>
          )}

          <form onSubmit={handleUpdateProfile} className="flex-1 flex flex-col gap-4">
            <div>
              <label htmlFor="cust-full-name" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Full name
              </label>
              <input
                id="cust-full-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
                className="w-full px-3.5 py-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-xl text-sm"
                placeholder="Your full name"
              />
            </div>

            <div>
              <label htmlFor="cust-email" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Primary email address
              </label>
              <div className="relative">
                <input
                  id="cust-email"
                  type="email"
                  value={user?.email || ''}
                  disabled
                  className="w-full pl-9 pr-24 py-2.5 border border-[#E0CFAF] dark:border-[#243966] rounded-xl text-sm"
                />
                <Mail className="w-4 h-4 text-[#7E8AA4] absolute left-3 top-3 pointer-events-none" />
                <span className="absolute right-2.5 top-2 text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200 dark:border-emerald-800">
                  Verified
                </span>
              </div>
              <p className="text-[11px] text-[#556585] dark:text-[#98A7C4] mt-1">
                Linked directly to your warranty certificates and claim records, so it cannot be edited.
              </p>
            </div>

            <div>
              <label htmlFor="cust-phone" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Phone number
              </label>
              <SriLankaPhoneInput
                id="cust-phone"
                value={phone}
                onChange={setPhone}
                onBlur={() => setPhone((prev) => formatSriLankaPhone(prev))}
                hasError={Boolean(phone.trim() && validateSriLankaPhone(phone))}
              />
              <p className="text-[11px] text-[#556585] dark:text-[#98A7C4] mt-1">
                Retailers use this number to reach you regarding warranty repairs or replacements.
              </p>
            </div>

            <div className="mt-auto pt-2 flex flex-wrap items-center justify-end gap-2.5">
              {isDirty && (
                <button
                  type="button"
                  onClick={handleResetProfile}
                  disabled={profileSaving}
                  className="px-4 py-2.5 border border-[#D6C39E] dark:border-[#2C4375] text-[#36486B] dark:text-[#C4CEDF] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] rounded-xl text-xs font-semibold transition inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>Reset</span>
                </button>
              )}
              <button
                type="submit"
                disabled={profileSaving || !isDirty}
                className="w-full sm:w-auto px-5 py-2.5 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] rounded-xl text-xs font-bold shadow-xs transition inline-flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
              >
                {profileSaving ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                    <span>Saving changes...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Save changes</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </section>

        {/* Password & Security Card */}
        <PasswordSecurityCard />
      </div>

      {/* Verified Linked Emails Overview (Full Width) */}
      <section className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 space-y-4">
        <div className="flex items-center justify-between gap-3 pb-3 border-b border-[#E5D6B8] dark:border-[#243966]">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2C4375]">
              <Link2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
                Linked Purchase Emails
              </h3>
              <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
                Verified secondary emails used to match store receipts to your wallet
              </p>
            </div>
          </div>
          <Link
            to="/customer/find-purchases"
            className="inline-flex items-center gap-1 text-xs font-bold text-[#142344] dark:text-[#FFB020] hover:underline shrink-0"
          >
            <span>Manage</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {secondaryEmails.length === 0 ? (
          <div className="p-4 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-[#556585] dark:text-[#98A7C4] leading-relaxed">
              No secondary emails linked yet. If a retailer issued a receipt to another address, verify it to pull those warranties into your wallet.
            </p>
            <Link
              to="/customer/find-purchases"
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#0B152B] hover:opacity-90 transition shrink-0 text-center"
            >
              Link an email
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {secondaryEmails.map((item) => (
              <div
                key={item.email}
                className="px-4 py-3 rounded-2xl bg-[#F3E5C6]/65 dark:bg-[#142344]/60 border border-[#E5D6B8] dark:border-[#243966] flex items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
                  <span className="text-xs font-semibold text-[#142344] dark:text-[#FAF3E3] truncate">
                    {item.email}
                  </span>
                </div>
                <span className="text-[11px] font-medium text-[#556585] dark:text-[#98A7C4] shrink-0">
                  {item.linkedPurchasesCount} linked {item.linkedPurchasesCount === 1 ? 'purchase' : 'purchases'}
                </span>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Platform Review & Rating */}
      <PlatformReviewCard />

      {/* Theme Preferences */}
      <ThemeSettingsCard />

      {/* Account Access & Deactivation */}
      <section className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="p-2.5 rounded-xl bg-amber-100/80 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 border border-amber-300/70 dark:border-amber-800/60 shrink-0">
              <PauseCircle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
                Pause or Deactivate Account
              </h3>
              <p className="text-xs text-[#556585] dark:text-[#98A7C4] mt-1 max-w-xl leading-relaxed">
                Deactivating signs you out and pauses account access. Your {warrantyCount ?? 0} warranty records and {claimsCount ?? 0} claim histories stay safely preserved, and you can reactivate anytime by signing back in.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDeactivateModalOpen(true)}
            className="px-4 py-2.5 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 border border-amber-300 dark:border-amber-800/60 rounded-xl text-xs font-bold transition shrink-0 cursor-pointer self-start sm:self-center"
          >
            Deactivate account
          </button>
        </div>
      </section>

      {/* Deactivate Confirmation Modal */}
      {deactivateModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#080F1E]/75 backdrop-blur-xs"
          onClick={() => {
            if (!deactivating) setDeactivateModalOpen(false);
          }}
        >
          <div
            className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl max-w-md w-full p-6 shadow-2xl border border-[#E0CFAF] dark:border-[#2C4375] space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-400 flex items-center justify-center shrink-0">
                <AlertCircle className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-display text-lg font-bold text-[#142344] dark:text-[#FAF3E3]">
                  Deactivate your account?
                </h3>
                <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
                  You can restore access whenever you return
                </p>
              </div>
            </div>

            {deactivateError && (
              <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 rounded-xl text-xs">
                {deactivateError}
              </div>
            )}

            <div className="p-3.5 bg-[#EFE2C8]/70 dark:bg-[#142344]/70 border border-[#E0CFAF] dark:border-[#243966] rounded-2xl text-xs space-y-2 text-[#25365B] dark:text-[#D2DCEB]">
              <div className="flex items-start gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Records preserved:</strong> All {warrantyCount ?? 0} registered warranties and {claimsCount ?? 0} claim records remain intact.
                </span>
              </div>
              <p className="text-[#556585] dark:text-[#98A7C4]">
                You will be signed out of this session immediately. Sign in again later to reactivate.
              </p>
            </div>

            <div>
              <label htmlFor="deactivate-reason" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
                Reason (optional)
              </label>
              <textarea
                id="deactivate-reason"
                rows={2}
                placeholder="Share why you are pausing your account..."
                value={deactivateReason}
                onChange={(e) => setDeactivateReason(e.target.value)}
                className="w-full text-xs p-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-xl"
              />
            </div>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setDeactivateModalOpen(false)}
                disabled={deactivating}
                className="px-4 py-2 text-xs font-semibold text-[#36486B] dark:text-[#C4CEDF] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] rounded-xl transition cursor-pointer"
              >
                Keep active
              </button>
              <button
                type="button"
                onClick={handleDeactivateAccount}
                disabled={deactivating}
                className="px-4 py-2 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-xl shadow-xs transition flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {deactivating && (
                  <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                )}
                <span>Confirm deactivation</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
