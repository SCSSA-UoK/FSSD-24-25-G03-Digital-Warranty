import React, { useEffect, useState } from 'react';
import { warrantyApi } from '../../api';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { Warranty } from '../../types';
import { QRCodeSVG } from 'qrcode.react';
import {
  ShieldCheck,
  QrCode,
  Search,
  Send,
  Printer,
  Download,
  Loader2,
  Calendar,
  Store,
  CheckCircle2,
  RefreshCw,
  ArrowRight,
  X,
  Receipt,
  Clock,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { CardGridSkeleton } from '../../components/Skeleton';
import { LanguageSwitcher } from '../../components/LanguageSwitcher';
import { CUSTOMER_TRANSLATIONS } from '../../utils/customerI18n';
import { SITE_TRANSLATIONS } from '../../utils/siteI18n';

export const CustomerWarranties: React.FC = () => {
  const { user } = useAuth();
  const { lang, setLang } = useLanguage();
  const [warranties, setWarranties] = useState<Warranty[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [qrModalWarranty, setQrModalWarranty] = useState<Warranty | null>(null);
  const [certModalWarranty, setCertModalWarranty] = useState<Warranty | null>(null);
  const [downloadingPdf, setDownloadingPdf] = useState(false);
  const navigate = useNavigate();

  const certT = CUSTOMER_TRANSLATIONS[lang].certificate;
  const tCust = SITE_TRANSLATIONS[lang].customer;

  const fetchWarranties = async () => {
    try {
      setLoading(true);
      const res = await warrantyApi.getCustomerWarranties();
      setWarranties(res.content);
    } catch (err) {
      console.error('Failed to load warranties', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchWarranties();
    const onRefresh = () => fetchWarranties();
    window.addEventListener('warrantrack:refresh', onRefresh);
    return () => window.removeEventListener('warrantrack:refresh', onRefresh);
  }, []);

  const getWarrantyProgress = (startDateStr: string, expiryDateStr: string) => {
    const start = new Date(startDateStr).getTime();
    const expiry = new Date(expiryDateStr).getTime();
    const now = new Date().getTime();

    const totalDuration = expiry - start;
    if (totalDuration <= 0) {
      return { daysRemaining: 0, percentRemaining: 0, isExpired: true, isExpiringSoon: false };
    }

    const remainingTime = expiry - now;
    const daysRemaining = Math.max(0, Math.ceil(remainingTime / (1000 * 60 * 60 * 24)));
    const percentRemaining = Math.max(0, Math.min(100, Math.round((remainingTime / totalDuration) * 100)));

    const isExpired = remainingTime <= 0;
    const isExpiringSoon = !isExpired && daysRemaining <= 30;

    return { daysRemaining, percentRemaining, isExpired, isExpiringSoon };
  };

  const handlePrintCertificate = () => {
    window.print();
  };

  const handleDownloadCertificatePdf = async () => {
    if (!certModalWarranty) return;
    setDownloadingPdf(true);
    try {
      const { downloadWarrantyCertificatePdf } = await import('../../utils/warrantyCertificatePdf');
      await downloadWarrantyCertificatePdf(certModalWarranty, user?.name);
    } finally {
      setDownloadingPdf(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (certModalWarranty) setCertModalWarranty(null);
        else if (qrModalWarranty) setQrModalWarranty(null);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [certModalWarranty, qrModalWarranty]);

  const filtered = warranties.filter(
    (w) =>
      w.productName.toLowerCase().includes(search.toLowerCase()) ||
      (w.retailerBusinessName && w.retailerBusinessName.toLowerCase().includes(search.toLowerCase())) ||
      (w.productBrand && w.productBrand.toLowerCase().includes(search.toLowerCase())) ||
      (w.serialNumber && w.serialNumber.toLowerCase().includes(search.toLowerCase())) ||
      (w.invoiceNumber && w.invoiceNumber.toLowerCase().includes(search.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Title */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 print:hidden">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{tCust.warrantiesTitle}</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            {tCust.warrantiesSubtitle}
          </p>
        </div>
        <button
          onClick={fetchWarranties}
          disabled={loading}
          className="px-3.5 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 font-medium rounded-lg hover:bg-slate-50 dark:hover:bg-slate-700 transition text-sm shadow-xs self-start flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} /> Refresh
        </button>
      </div>

      {/* Search */}
      <div className="relative max-w-md print:hidden">
        <Search className="w-4 h-4 absolute left-3 top-3 text-slate-400 dark:text-slate-500" />
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search by product name, brand, serial #, retailer..."
          className="w-full pl-9 pr-4 py-2 border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500"
        />
      </div>

      {/* Grid of Warranty Cards */}
      {loading ? (
        <div className="print:hidden">
          <CardGridSkeleton count={6} variant="warranty" label="Loading your warranties" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-500 dark:text-slate-400 space-y-3 print:hidden">
          <ShieldCheck className="w-12 h-12 mx-auto text-slate-300 dark:text-slate-600" />
          <h3 className="font-bold text-slate-800 dark:text-slate-100">No warranties found</h3>
          <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">
            You don't have any digital warranties matching your filter. Purchases made with your verified email address are automatically linked to your account.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-5 print:hidden">
          {filtered.map((w) => {
            const prog = getWarrantyProgress(w.startDate, w.expiryDate);
            return (
              <div
                key={w.id}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-xs hover:border-slate-300 dark:hover:border-slate-700 transition overflow-hidden flex flex-col justify-between"
              >
                {/* Card Header */}
                <div className="px-4 py-3.5 border-b border-[#E5D6B8] dark:border-[#243966] flex items-start justify-between gap-3 bg-[#EFE2C8]/60 dark:bg-[#1B2C52]/70">
                  <div className="min-w-0 flex-1">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 block truncate">
                      {w.retailerBusinessName}
                    </span>
                    <h3 className="text-base font-bold text-slate-900 dark:text-slate-100 mt-0.5 leading-snug truncate">
                      {w.productName}
                    </h3>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 mt-1">
                      <span className="text-xs text-slate-500 dark:text-slate-400 truncate">
                        {w.productBrand} {w.productModel ? `(${w.productModel})` : ''}
                      </span>
                      {w.serialNumber && (
                        <span className="inline-flex items-center font-mono text-[11px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700">
                          S/N: {w.serialNumber}
                        </span>
                      )}
                    </div>
                  </div>
                  {prog.isExpired ? (
                    <span className="shrink-0 bg-rose-100 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                      EXPIRED
                    </span>
                  ) : prog.isExpiringSoon ? (
                    <span className="shrink-0 bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800/60 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                      EXPIRING SOON
                    </span>
                  ) : (
                    <span className="shrink-0 bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[11px] px-2.5 py-0.5 rounded-full font-bold">
                      ACTIVE
                    </span>
                  )}
                </div>

                {/* Card Body */}
                <div className="p-4 space-y-2.5 text-xs text-slate-600 dark:text-slate-300">
                  {/* Unified Coverage Timeline & Dates */}
                  <div className="bg-slate-50 dark:bg-slate-800/60 px-3 py-2.5 rounded-xl border border-slate-100 dark:border-slate-700/60 space-y-2">
                    <div className="space-y-1">
                      <div className="flex items-center justify-between text-[11px] font-semibold">
                        <span className={prog.isExpired ? 'text-rose-600 dark:text-rose-400' : prog.isExpiringSoon ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-700 dark:text-emerald-400'}>
                          {prog.isExpired ? 'Coverage Ended' : `${prog.daysRemaining} days remaining`}
                        </span>
                        <span className="text-slate-400 dark:text-slate-500">{prog.percentRemaining}% coverage</span>
                      </div>
                      <div className="w-full bg-slate-200 dark:bg-slate-700 rounded-full h-1.5 overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            prog.isExpired ? 'bg-rose-500' : prog.isExpiringSoon ? 'bg-amber-500' : 'bg-emerald-500'
                          }`}
                          style={{ width: `${prog.percentRemaining}%` }}
                        />
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/70 dark:border-slate-700/60">
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-semibold">Start Date</span>
                        <span className="font-medium text-slate-800 dark:text-slate-200">{w.startDate}</span>
                      </div>
                      <div>
                        <span className="text-[10px] text-slate-400 dark:text-slate-500 block font-semibold">Expiry Date (Inclusive)</span>
                        <span className={`font-semibold ${w.eligibleForClaim ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'}`}>
                          {w.expiryDate}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div>
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 font-semibold block mb-0.5">Coverage Policy Snapshot</span>
                    <p className="line-clamp-2 text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-800 px-2.5 py-2 rounded-lg border border-slate-100 dark:border-slate-700 text-[11px]">
                      {w.termsSnapshot}
                    </p>
                  </div>

                  {/* Digital Warranty Passport QR Snapshot */}
                  <div className="flex items-center justify-between gap-3 px-3 py-2 bg-slate-50/80 dark:bg-slate-800/50 rounded-xl border border-slate-100 dark:border-slate-700/60">
                    <div className="space-y-0.5 min-w-0">
                      <div className="flex items-center gap-1.5 text-[10px] font-bold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                        <QrCode className="w-3.5 h-3.5 shrink-0" /> Digital Passport QR
                      </div>
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 truncate">Scan or click to enlarge verification code</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setQrModalWarranty(w)}
                      className="p-1 bg-white rounded-lg border border-slate-200 dark:border-slate-700 shadow-2xs hover:border-indigo-500 hover:ring-2 hover:ring-indigo-500/20 transition shrink-0 cursor-pointer flex items-center justify-center group"
                      title="Click to enlarge QR Code"
                    >
                      <QRCodeSVG
                        value={`${window.location.origin}/verify/${w.qrToken}`}
                        size={40}
                        className="block group-hover:scale-105 transition-transform"
                      />
                    </button>
                  </div>
                </div>

                {/* Card Footer */}
                <div className="px-4 py-2.5 bg-slate-50 dark:bg-slate-800/60 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2 flex-wrap">
                  <button
                    onClick={() => setCertModalWarranty(w)}
                    className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:text-indigo-600 dark:hover:text-indigo-400 transition cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" /> {tCust.viewCertificate}
                  </button>

                  {w.eligibleForClaim ? (
                    <button
                      onClick={() => navigate('/customer/submit-claim', { state: { warrantyId: w.id } })}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 text-white rounded-lg text-xs font-semibold hover:bg-emerald-700 transition cursor-pointer shadow-2xs"
                    >
                      <Send className="w-3.5 h-3.5" /> {tCust.submitClaim}
                    </button>
                  ) : (
                    <span className="text-[11px] text-slate-400 dark:text-slate-500 italic">{tCust.expiredClosed}</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* QR Modal */}
      {qrModalWarranty && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 z-50 print:hidden">
          <div className="bg-white dark:bg-slate-900 rounded-2xl max-w-sm w-full p-6 shadow-xl border border-slate-200 dark:border-slate-800 text-center space-y-4 max-h-[90dvh] overflow-y-auto">
            <h3 className="text-lg font-bold text-slate-900 dark:text-slate-100">Digital Warranty QR</h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {qrModalWarranty.productName} &bull; {qrModalWarranty.retailerBusinessName}
            </p>
            {qrModalWarranty.serialNumber && (
              <div className="inline-flex items-center font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 border border-slate-200 dark:border-slate-700 break-all max-w-full">
                S/N: {qrModalWarranty.serialNumber}
              </div>
            )}

            <div className="flex justify-center">
              <div className="p-4 bg-white rounded-xl border border-slate-200 dark:border-slate-700 shadow-xs flex items-center justify-center">
                <QRCodeSVG
                  value={`${window.location.origin}/verify/${qrModalWarranty.qrToken}`}
                  size={180}
                  className="block"
                />
              </div>
            </div>

            <div className="text-xs text-slate-500 dark:text-slate-400">
              Expiry Date:{' '}
              <span className="font-semibold text-slate-800 dark:text-slate-200">{qrModalWarranty.expiryDate}</span>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <Link
                to={`/verify/${qrModalWarranty.qrToken}`}
                className="px-4 py-2 bg-indigo-600 text-white rounded-lg text-xs font-semibold hover:bg-indigo-700 transition flex items-center justify-center gap-1.5"
              >
                Open Verification Page <ArrowRight className="w-3.5 h-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setQrModalWarranty(null)}
                className="px-4 py-2 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-300 rounded-lg text-xs font-medium hover:bg-slate-50 dark:hover:bg-slate-800 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Printable Digital Warranty Certificate Modal */}
      {certModalWarranty && (() => {
        const certProg = getWarrantyProgress(certModalWarranty.startDate, certModalWarranty.expiryDate);
        const verifyUrl = `${window.location.origin}/verify/${certModalWarranty.qrToken}`;
        const durationLabel = certModalWarranty.warrantyDurationSnapshot && certModalWarranty.warrantyUnitSnapshot
          ? `${certModalWarranty.warrantyDurationSnapshot} ${certModalWarranty.warrantyUnitSnapshot.toLowerCase()}`
          : certT.standardCoverage;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Digital Warranty Certificate"
            className="fixed inset-0 bg-[#080F1E]/75 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 z-50 overflow-y-auto"
          >
            <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl max-w-2xl w-full p-4 sm:p-6 shadow-2xl border border-[#E0CFAF] dark:border-[#243966] space-y-4 relative print:bg-white print:text-black print:p-0 print:border-none print:shadow-none print:max-w-full my-auto max-h-[90dvh] overflow-y-auto">
              {/* Modal Top Bar (Hidden on print) */}
              <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#E0CFAF] dark:border-[#243966] print:hidden flex-wrap">
                <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-[#142344] dark:text-[#FAF3E3]">
                  <ShieldCheck className="w-4 h-4 text-[#FFB020]" />
                  <span>{certT.title}</span>
                </div>
                <div className="flex items-center gap-2">
                  <LanguageSwitcher lang={lang} onChange={setLang} variant="surface" />
                  <button
                    type="button"
                    onClick={() => setCertModalWarranty(null)}
                    aria-label="Close certificate"
                    className="p-1.5 rounded-lg text-[#4D5F82] dark:text-[#98A7C4] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              {/* Executive Certificate Document */}
              <div className="bg-white dark:bg-[#0D182E] border border-[#E0CFAF] dark:border-[#243966] rounded-2xl overflow-hidden shadow-sm print:rounded-none print:border print:border-[#E0CFAF] print:shadow-none print:bg-white print:text-black">
                {/* Navy Letterhead Band */}
                <div className="bg-[#142344] text-[#FAF3E3] px-5 sm:px-7 py-5 border-b-4 border-[#FFB020] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#FFB020]">
                      {certT.platformTagline}
                    </div>
                    <h2 className="font-display text-lg sm:text-xl font-black tracking-tight text-white mt-0.5">
                      {certT.title}
                    </h2>
                    <p className="text-[11px] text-[#C4CEDF] mt-0.5">
                      {certT.subtitle}
                    </p>
                  </div>

                  <div className="shrink-0">
                    <span
                      className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-wider ${
                        certProg.isExpired
                          ? 'bg-rose-600 text-white'
                          : certProg.isExpiringSoon
                          ? 'bg-[#FFB020] text-[#142344]'
                          : 'bg-[#FFB020] text-[#142344]'
                      }`}
                    >
                      {certProg.isExpired ? <Clock className="w-3.5 h-3.5" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                      {certProg.isExpired
                        ? certT.expired
                        : certProg.isExpiringSoon
                        ? certT.expiringLabel(certProg.daysRemaining)
                        : certT.activeCoverage}
                    </span>
                  </div>
                </div>

                {/* Certificate Body */}
                <div className="p-5 sm:p-7 space-y-5">
                  {/* Registered Product Showcase */}
                  <div className="text-center p-4 sm:p-5 rounded-xl bg-[#FAF3E3]/75 dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] space-y-1.5">
                    <div className="text-[10px] font-extrabold uppercase tracking-[0.14em] text-[#4D5F82] dark:text-[#98A7C4]">
                      {certT.registeredProduct}
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-black text-[#142344] dark:text-[#FAF3E3]">
                      {certModalWarranty.productName}
                    </h3>
                    <div className="text-xs sm:text-sm font-medium text-[#36486B] dark:text-[#C4CEDF]">
                      {certModalWarranty.productBrand}{' '}
                      {certModalWarranty.productModel ? `(${certModalWarranty.productModel})` : ''}
                    </div>
                    {certModalWarranty.serialNumber && (
                      <div className="pt-1">
                        <span className="inline-block font-mono text-xs font-bold px-3 py-1 rounded-lg bg-white dark:bg-[#0C162B] text-[#142344] dark:text-[#FFB020] border border-[#D6C39E] dark:border-[#2A4172] break-all max-w-full">
                          S/N: {certModalWarranty.serialNumber}
                        </span>
                      </div>
                    )}
                  </div>

                  {/* 2x2 Coverage Metadata Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966]">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5">
                        <Store className="w-3.5 h-3.5 text-[#FFB020]" />
                        {certT.authorizedRetailer}
                      </span>
                      <div className="font-bold text-sm text-[#142344] dark:text-[#FAF3E3] mt-1">
                        {certModalWarranty.retailerBusinessName}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966]">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5">
                        <Receipt className="w-3.5 h-3.5 text-[#FFB020]" />
                        {certT.invoiceReference}
                      </span>
                      <div className="font-mono font-bold text-sm text-[#142344] dark:text-[#FAF3E3] mt-1">
                        {certModalWarranty.invoiceNumber || certT.registeredPurchase}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966]">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#FFB020]" />
                        {certT.coveragePeriod}
                      </span>
                      <div
                        className={`font-bold text-sm mt-1 tabular-nums ${
                          certProg.isExpired
                            ? 'text-rose-600 dark:text-rose-400'
                            : 'text-emerald-700 dark:text-emerald-400'
                        }`}
                      >
                        {certModalWarranty.startDate} &rarr; {certModalWarranty.expiryDate}
                      </div>
                    </div>

                    <div className="p-3.5 rounded-xl bg-white dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966]">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4D5F82] dark:text-[#98A7C4] flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#FFB020]" />
                        {certT.warrantyDuration}
                      </span>
                      <div className="font-bold text-sm text-[#142344] dark:text-[#FAF3E3] mt-1 capitalize">
                        {durationLabel}
                      </div>
                    </div>
                  </div>

                  {/* Policy Terms */}
                  <div className="p-3.5 sm:p-4 rounded-xl bg-[#FAF3E3]/55 dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] text-xs space-y-1">
                    <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#4D5F82] dark:text-[#98A7C4] block">
                      {certT.policyTerms}
                    </span>
                    <p className="text-[#36486B] dark:text-[#C4CEDF] leading-relaxed">
                      {certModalWarranty.termsSnapshot || certT.defaultTerms}
                    </p>
                  </div>

                  {/* Verified QR Footer Band */}
                  <div className="p-4 rounded-xl bg-[#142344] text-[#FAF3E3] flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="text-center sm:text-left space-y-1 min-w-0">
                      <div className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[#FFB020]">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        {certT.verifiedDigitalRecord}
                      </div>
                      <p className="text-[11px] text-[#C4CEDF]">
                        {certT.scanInstructions}
                      </p>
                      <div className="font-mono text-[10px] text-[#98A7C4] break-all pt-0.5">
                        ID: {certModalWarranty.qrToken}
                      </div>
                    </div>

                    <div className="p-2 bg-white rounded-xl shrink-0">
                      <QRCodeSVG
                        value={verifyUrl}
                        size={88}
                        fgColor="#142344"
                        bgColor="#FFFFFF"
                        level="M"
                        className="block"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Action Footer (Hidden on print) */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#E0CFAF] dark:border-[#243966] print:hidden flex-wrap">
                <button
                  type="button"
                  disabled={downloadingPdf}
                  onClick={handleDownloadCertificatePdf}
                  className="px-4 py-2 bg-[#142344] hover:bg-[#1E3360] dark:bg-[#1B2C52] dark:hover:bg-[#243966] disabled:opacity-50 text-[#FAF3E3] rounded-xl text-xs font-bold flex items-center gap-1.5 transition cursor-pointer"
                >
                  {downloadingPdf ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />}
                  {certT.downloadPdf}
                </button>
                <button
                  type="button"
                  onClick={handlePrintCertificate}
                  className="px-4 py-2 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] rounded-xl text-xs font-extrabold flex items-center gap-1.5 shadow-xs transition cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  {certT.printCertificate}
                </button>
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
