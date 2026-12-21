import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { warrantyApi } from '../../api';
import { PublicWarranty } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { ShieldAlert, CheckCircle2, Clock, Calendar, Store, Package, X, ShieldCheck } from 'lucide-react';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';
import { PublicVerifySkeleton } from '../../components/Skeleton';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { CUSTOMER_TRANSLATIONS } from '../../utils/customerI18n';

export const PublicVerify: React.FC = () => {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [warranty, setWarranty] = useState<PublicWarranty | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const { lang, setLang } = useLanguage();
  const navigate = useNavigate();
  const { user } = useAuth();

  const t = CUSTOMER_TRANSLATIONS[lang].verify;

  const handleClose = () => {
    if (window.history.state && window.history.state.idx > 0) {
      navigate(-1);
    } else if (window.history.length > 1 && document.referrer.includes(window.location.host)) {
      navigate(-1);
    } else if (user) {
      if (user.role === 'CUSTOMER') {
        navigate('/customer/warranties');
      } else if (user.role === 'RETAILER') {
        navigate('/retailer/purchases');
      } else if (user.role === 'ADMIN') {
        navigate('/admin');
      } else {
        navigate('/');
      }
    } else {
      if (window.opener) {
        window.close();
      } else {
        navigate('/');
      }
    }
  };

  useEffect(() => {
    const verify = async () => {
      if (!qrToken) return;
      try {
        setLoading(true);
        const data = await warrantyApi.verifyPublicWarranty(qrToken);
        setWarranty(data);
      } catch (err: any) {
        setError(err.response?.data?.message || 'Invalid or unrecognized warranty verification token.');
      } finally {
        setLoading(false);
      }
    };
    verify();
  }, [qrToken]);

  if (loading) {
    return <PublicVerifySkeleton />;
  }

  if (error || !warranty) {
    return (
      <div className="min-h-[100dvh] bg-[#F3E5C6] dark:bg-[#080F1E] bg-linen-dots flex items-center justify-center p-3 sm:p-4 transition-colors relative overflow-hidden">
        <AuthGeometricBackdrop />
        <div className="relative z-10 max-w-md w-full mx-auto p-6 sm:p-8 bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-rose-300 dark:border-rose-800/60 shadow-xl text-center space-y-4">
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 text-[#556585] hover:text-[#142344] dark:hover:text-[#FAF3E3] rounded-full transition cursor-pointer"
            title="Close"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
          <div className="bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 w-14 h-14 rounded-2xl mx-auto flex items-center justify-center">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div className="flex justify-center">
            <LanguageSwitcher lang={lang} onChange={setLang} variant="surface" />
          </div>
          <h2 className="font-display text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
            {t.verificationFailed}
          </h2>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC]">{error || t.invalidTokenFallback}</p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 border border-[#D6C39E] dark:border-[#283E6B] text-[#142344] dark:text-[#FAF3E3] rounded-full text-sm font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
            >
              {t.close}
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] rounded-full text-sm font-bold transition"
            >
              {t.returnHome}
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[100dvh] bg-[#F3E5C6] dark:bg-[#080F1E] bg-linen-dots flex items-center justify-center p-3 sm:p-4 transition-colors relative overflow-hidden">
      <AuthGeometricBackdrop />

      <div className="relative z-10 w-full max-w-xl mx-auto bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.28)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] overflow-hidden animate-reveal">
        {/* Header Banner */}
        <div className="relative bg-[#142344] dark:bg-[#080F1E] px-5 py-5 sm:px-7 sm:py-6 text-[#FAF3E3] text-center flex flex-col items-center gap-2 overflow-hidden border-b border-[#243966]">
          <div
            className="pointer-events-none absolute -bottom-10 -right-10 w-32 h-32 rounded-full bg-[#FFB020]/15"
            aria-hidden="true"
          />
          {/* Top bar: Language switcher + close button */}
          <div className="w-full flex items-center justify-between gap-2 mb-1">
            <LanguageSwitcher lang={lang} onChange={setLang} variant="navy" />
            <button
              type="button"
              onClick={handleClose}
              className="p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF3E3] transition cursor-pointer flex items-center justify-center"
              title={t.close}
              aria-label={t.close}
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-0.5 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
              warranty.currentlyValid
                ? 'bg-[#FFB020] text-[#142344]'
                : 'bg-rose-500 text-white'
            }`}
          >
            {warranty.currentlyValid ? (
              <CheckCircle2 className="w-3.5 h-3.5" />
            ) : (
              <Clock className="w-3.5 h-3.5" />
            )}
            <span>{warranty.currentlyValid ? t.verifiedActive : t.expired}</span>
          </div>

          <div className="flex items-center gap-2 mt-0.5">
            <ShieldCheck className="w-6 h-6 text-[#FFB020] shrink-0" />
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
              {warranty.currentlyValid ? t.validHeading : t.expiredHeading}
            </h2>
          </div>
          <p className="text-[11px] text-[#C4CEDF]">
            {t.officialRecord}
          </p>
        </div>

        {/* Non-sensitive Public Details */}
        <div className="p-5 sm:px-7 sm:py-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pb-4 border-b border-[#E5D6B8] dark:border-[#243966]">
            <div className="flex items-start gap-2.5 min-w-0">
              <div className="p-2.5 bg-[#EFE2C8] dark:bg-[#1B2C52] rounded-xl text-[#142344] dark:text-[#FFB020] shrink-0">
                <Package className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider">
                  {t.product}
                </div>
                <div className="font-display font-extrabold text-sm sm:text-[15px] text-[#142344] dark:text-[#FAF3E3] leading-snug break-words">
                  {warranty.productBrand} {warranty.productName}
                </div>
                <div className="text-xs text-[#4D5F82] dark:text-[#B8C4DC] break-words">
                  {t.model}: {warranty.productModel}
                </div>
                {warranty.serialNumber && (
                  <div className="mt-1 inline-flex items-center text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-[#F3E5C6] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2B4378] break-all">
                    S/N: {warranty.serialNumber}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-start gap-2.5 min-w-0">
              <div className="p-2.5 bg-[#EFE2C8] dark:bg-[#1B2C52] rounded-xl text-[#142344] dark:text-[#FFB020] shrink-0">
                <Store className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider">
                  {t.authorizedRetailer}
                </div>
                <div className="font-bold text-sm sm:text-[15px] text-[#142344] dark:text-[#FAF3E3] leading-snug break-words">
                  {warranty.retailerBusinessName}
                </div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 sm:gap-3.5">
            <div className="px-3.5 py-3 rounded-xl bg-[#F3E5C6] dark:bg-[#0D182E] border border-[#E0CFAF] dark:border-[#243966]">
              <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#142344] dark:text-[#FFB020] shrink-0" /> {t.startDate}
              </div>
              <div className="font-bold text-xs sm:text-sm text-[#142344] dark:text-[#FAF3E3] mt-1">
                {warranty.startDate}
              </div>
            </div>
            <div className="px-3.5 py-3 rounded-xl bg-[#F3E5C6] dark:bg-[#0D182E] border border-[#E0CFAF] dark:border-[#243966]">
              <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#142344] dark:text-[#FFB020] shrink-0" /> {t.expiryDate}
              </div>
              <div
                className={`font-bold text-xs sm:text-sm mt-1 ${
                  warranty.currentlyValid
                    ? 'text-emerald-700 dark:text-emerald-400'
                    : 'text-rose-600 dark:text-rose-400'
                }`}
              >
                {warranty.expiryDate}
              </div>
            </div>
          </div>

          {warranty.termsSummary && (
            <div>
              <div className="text-[10px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider mb-1">
                {t.coverageTerms}
              </div>
              <p className="text-xs text-[#36486B] dark:text-[#C4CEDF] bg-[#F3E5C6] dark:bg-[#0D182E] px-3.5 py-3 rounded-xl border border-[#E0CFAF] dark:border-[#243966] leading-relaxed line-clamp-4">
                {warranty.termsSummary}
              </p>
            </div>
          )}

          <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] text-center pt-2.5 border-t border-[#E5D6B8]/70 dark:border-[#243966]">
            {t.privacyNotice}
          </div>
        </div>
      </div>
    </div>
  );
};
