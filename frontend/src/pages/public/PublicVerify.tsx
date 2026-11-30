import React, { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { warrantyApi } from '../../api';
import { PublicWarranty } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { ShieldAlert, CheckCircle2, Clock, Calendar, Store, Package, X, ShieldCheck } from 'lucide-react';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';

export const PublicVerify: React.FC = () => {
  const { qrToken } = useParams<{ qrToken: string }>();
  const [warranty, setWarranty] = useState<PublicWarranty | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const navigate = useNavigate();
  const { user } = useAuth();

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
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#F3E5C6] dark:bg-[#080F1E] bg-linen-dots gap-3">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#142344] dark:border-[#FFB020]"></div>
        <p className="text-xs text-[#36486B] dark:text-[#B8C4DC] font-semibold">
          Validating warranty verification token...
        </p>
      </div>
    );
  }

  if (error || !warranty) {
    return (
      <div className="min-h-screen bg-[#F3E5C6] dark:bg-[#080F1E] bg-linen-dots py-12 px-4 transition-colors relative overflow-hidden">
        <AuthGeometricBackdrop />
        <div className="relative z-10 max-w-md mx-auto p-8 bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-rose-300 dark:border-rose-800/60 shadow-xl text-center space-y-4">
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
          <h2 className="font-display text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3]">
            Verification Failed
          </h2>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC]">{error}</p>
          <div className="pt-2 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleClose}
              className="px-5 py-2.5 border border-[#D6C39E] dark:border-[#283E6B] text-[#142344] dark:text-[#FAF3E3] rounded-full text-sm font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
            >
              Close
            </button>
            <Link
              to="/"
              className="px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] rounded-full text-sm font-bold transition"
            >
              Return to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#F3E5C6] dark:bg-[#080F1E] bg-linen-dots py-8 sm:py-14 px-3 sm:px-4 transition-colors relative overflow-hidden">
      <AuthGeometricBackdrop />

      <div className="relative z-10 max-w-lg mx-auto bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.28)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] overflow-hidden animate-reveal">
        {/* Header Banner */}
        <div className="relative bg-[#142344] dark:bg-[#080F1E] p-6 sm:p-7 text-[#FAF3E3] text-center flex flex-col items-center gap-2.5 overflow-hidden border-b border-[#243966]">
          <div
            className="pointer-events-none absolute -bottom-10 -right-10 w-32 h-32 rounded-full bg-[#FFB020]/15"
            aria-hidden="true"
          />
          {/* Top-right corner close button */}
          <button
            type="button"
            onClick={handleClose}
            className="absolute top-4 right-4 p-1.5 rounded-full bg-white/10 hover:bg-white/20 text-[#FAF3E3] transition cursor-pointer flex items-center justify-center"
            title="Close verification"
            aria-label="Close verification"
          >
            <X className="w-5 h-5" />
          </button>

          <div
            className={`inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-wider ${
              warranty.currentlyValid
                ? 'bg-[#FFB020] text-[#142344]'
                : 'bg-rose-500 text-white'
            }`}
          >
            {warranty.currentlyValid ? (
              <CheckCircle2 className="w-4 h-4" />
            ) : (
              <Clock className="w-4 h-4" />
            )}
            <span>{warranty.currentlyValid ? 'Verified Active' : 'Expired'}</span>
          </div>

          <div className="flex items-center gap-2 mt-1">
            <ShieldCheck className="w-6 h-6 text-[#FFB020]" />
            <h2 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
              {warranty.currentlyValid ? 'Valid Warranty Verified' : 'Warranty Expired'}
            </h2>
          </div>
          <p className="text-xs text-[#C4CEDF]">
            Official digital record from WarranTrack Platform
          </p>
        </div>

        {/* Non-sensitive Public Details */}
        <div className="p-4 sm:p-7 space-y-5">
          <div className="flex items-start gap-3.5 pb-4 border-b border-[#E5D6B8] dark:border-[#243966]">
            <div className="p-2.5 bg-[#EFE2C8] dark:bg-[#1B2C52] rounded-xl text-[#142344] dark:text-[#FFB020] shrink-0">
              <Package className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider">
                Product
              </div>
              <div className="font-display font-extrabold text-base text-[#142344] dark:text-[#FAF3E3] break-words">
                {warranty.productBrand} {warranty.productName}
              </div>
              <div className="text-xs text-[#4D5F82] dark:text-[#B8C4DC] break-words">
                Model: {warranty.productModel}
              </div>
              {warranty.serialNumber && (
                <div className="mt-1.5 inline-flex items-center text-[11px] font-mono font-bold px-2.5 py-0.5 rounded-full bg-[#F3E5C6] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2B4378] break-all">
                  S/N: {warranty.serialNumber}
                </div>
              )}
            </div>
          </div>

          <div className="flex items-start gap-3.5 pb-4 border-b border-[#E5D6B8] dark:border-[#243966]">
            <div className="p-2.5 bg-[#EFE2C8] dark:bg-[#1B2C52] rounded-xl text-[#142344] dark:text-[#FFB020] shrink-0">
              <Store className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider">
                Authorized Retailer
              </div>
              <div className="font-bold text-[#142344] dark:text-[#FAF3E3] break-words">
                {warranty.retailerBusinessName}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pb-4 border-b border-[#E5D6B8] dark:border-[#243966]">
            <div className="p-3.5 rounded-2xl bg-[#F3E5C6] dark:bg-[#0D182E] border border-[#E0CFAF] dark:border-[#243966]">
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Calendar className="w-3.5 h-3.5 text-[#142344] dark:text-[#FFB020]" /> Start Date
              </div>
              <div className="font-bold text-[#142344] dark:text-[#FAF3E3] mt-1">
                {warranty.startDate}
              </div>
            </div>
            <div className="p-3.5 rounded-2xl bg-[#F3E5C6] dark:bg-[#0D182E] border border-[#E0CFAF] dark:border-[#243966]">
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-[#142344] dark:text-[#FFB020]" /> Expiry Date (Inclusive)
              </div>
              <div
                className={`font-bold mt-1 ${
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
              <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] uppercase font-bold tracking-wider mb-1.5">
                Coverage Terms
              </div>
              <p className="text-xs text-[#36486B] dark:text-[#C4CEDF] bg-[#F3E5C6] dark:bg-[#0D182E] p-3.5 rounded-2xl border border-[#E0CFAF] dark:border-[#243966] leading-relaxed">
                {warranty.termsSummary}
              </p>
            </div>
          )}

          <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] text-center pt-1">
            Privacy Protection: Customer contact details and internal IDs are withheld in accordance with privacy requirements.
          </div>
        </div>
      </div>
    </div>
  );
};
