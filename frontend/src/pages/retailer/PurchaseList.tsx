import React, { useEffect, useState } from 'react';
import { purchaseApi } from '../../api';
import { Purchase } from '../../types';
import { TableSkeleton } from '../../components/Skeleton';
import { NavyBannerDecor } from '../../components/GeometricDecor';
import {
  ShoppingCart,
  QrCode,
  Search,
  ExternalLink,
  Download,
  Calendar,
  CheckCircle2,
  CreditCard,
  Receipt,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Barcode,
  Mail,
  User,
  X,
  Copy,
  Check,
  ArrowUpRight,
  Package,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';

export const PurchaseList: React.FC = () => {
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [filterTab, setFilterTab] = useState<'ALL' | 'WARRANTY' | 'BILL_ONLY' | 'LINKED' | 'UNCLAIMED'>('ALL');
  const [detailPurchase, setDetailPurchase] = useState<Purchase | null>(null);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  useEffect(() => {
    void fetchPurchases();
  }, []);

  // Lock body scroll and close details dialog on Escape
  useEffect(() => {
    if (!detailPurchase) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setDetailPurchase(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [detailPurchase]);

  const fetchPurchases = async () => {
    try {
      setLoading(true);
      const res = await purchaseApi.getPurchases();
      setPurchases(res.content || []);
    } catch (err) {
      console.error('Failed to load purchases', err);
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    if (!text) return;
    void navigator.clipboard.writeText(text);
    setCopiedText(text);
    setTimeout(() => setCopiedText(null), 1800);
  };

  const getLinkingBadge = (status: string, hasWarranty?: boolean) => {
    if (hasWarranty === false) {
      return (
        <span className="inline-flex items-center gap-1 bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-[#D6C39E] dark:border-[#2C4375]">
          Standard Sale (No Warranty)
        </span>
      );
    }
    switch (status) {
      case 'LINKED':
        return (
          <span className="inline-flex items-center gap-1 bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-emerald-300/70 dark:border-emerald-800/60">
            <CheckCircle2 className="w-3 h-3 text-emerald-600 dark:text-emerald-400" /> Linked to Customer
          </span>
        );
      case 'PENDING_VERIFICATION':
        return (
          <span className="inline-flex items-center gap-1 bg-[#FEF4DA] dark:bg-amber-950/60 text-[#8F5800] dark:text-[#FFB020] text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-[#FAD37A] dark:border-amber-800/60">
            <Clock className="w-3 h-3 text-amber-600 dark:text-[#FFB020]" /> Pending Verification
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] text-[11px] px-2.5 py-0.5 rounded-full font-bold border border-[#D6C39E] dark:border-[#2C4375]">
            Unclaimed by Customer
          </span>
        );
    }
  };

  const formatSaleTime = (isoString?: string) => {
    if (!isoString) return '—';
    try {
      const d = new Date(isoString);
      if (isNaN(d.getTime())) return '—';
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true });
    } catch {
      return '—';
    }
  };

  // Filter calculations
  const totalCount = purchases.length;
  const warrantyCount = purchases.filter((p) => p.hasWarranty !== false).length;
  const billOnlyCount = purchases.filter((p) => p.hasWarranty === false).length;
  const linkedCount = purchases.filter((p) => p.linkingStatus === 'LINKED').length;
  const unclaimedCount = purchases.filter((p) => p.linkingStatus !== 'LINKED' && p.hasWarranty !== false).length;

  const filtered = purchases.filter((p) => {
    if (filterTab === 'WARRANTY' && p.hasWarranty === false) return false;
    if (filterTab === 'BILL_ONLY' && p.hasWarranty !== false) return false;
    if (filterTab === 'LINKED' && p.linkingStatus !== 'LINKED') return false;
    if (filterTab === 'UNCLAIMED' && (p.linkingStatus === 'LINKED' || p.hasWarranty === false)) return false;

    const s = search.trim().toLowerCase();
    if (!s) return true;
    return (
      p.purchaseReference.toLowerCase().includes(s) ||
      p.productName.toLowerCase().includes(s) ||
      (p.serialNumber && p.serialNumber.toLowerCase().includes(s)) ||
      (p.customerEmail && p.customerEmail.toLowerCase().includes(s)) ||
      p.invoiceNumber.toLowerCase().includes(s) ||
      (p.productBrand && p.productBrand.toLowerCase().includes(s)) ||
      (p.productModel && p.productModel.toLowerCase().includes(s))
    );
  });

  const exportToCSV = () => {
    if (filtered.length === 0) return;
    const headers = [
      'Purchase Reference',
      'Invoice Number',
      'Serial Number (Unique)',
      'Product Name',
      'Brand & Model',
      'Customer Email',
      'Unit Price',
      'Quantity',
      'Sale Date',
      'Sale Time',
      'Warranty Status',
      'Ownership Status',
      'Warranty Start Date',
      'Warranty Expiry Date',
      'QR Token',
    ];

    const rows = filtered.map((p) => [
      p.purchaseReference,
      p.invoiceNumber,
      p.serialNumber || 'N/A',
      p.productName,
      `${p.productBrand || ''} ${p.productModel || ''}`.trim(),
      p.customerEmail || 'Walk-in Customer',
      p.unitPrice != null ? p.unitPrice.toFixed(2) : '0.00',
      p.quantity || 1,
      p.purchaseDate,
      formatSaleTime(p.createdAt),
      p.hasWarranty === false ? 'Bill Only (No Warranty)' : 'Active Digital Warranty',
      p.linkingStatus,
      p.warranty?.startDate || '',
      p.warranty?.expiryDate || '',
      p.warranty?.qrToken || '',
    ]);

    const csvContent =
      'data:text/csv;charset=utf-8,' +
      [headers.join(','), ...rows.map((r) => r.map((field) => `"${String(field).replace(/"/g, '""')}"`).join(','))].join(
        '\n'
      );

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement('a');
    link.setAttribute('href', encodedUri);
    link.setAttribute('download', `warrantrack_purchases_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div className="space-y-6">
      {/* Top Header & Quick Action Buttons */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold tracking-tight text-[#142344] dark:text-[#FAF3E3]">
            Purchases &amp; Issued Warranties
          </h1>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC] mt-0.5">
            Auditable sales ledger tracking customer purchases, serial numbers, and digital warranty certificates
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={exportToCSV}
            disabled={filtered.length === 0}
            className="px-4 py-2 border border-[#E0CFAF] dark:border-[#263C6E] text-[#142344] dark:text-[#FAF3E3] bg-[#FAF3E3] dark:bg-[#101D38] font-bold rounded-full hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition text-xs shadow-2xs flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            title="Export filtered records as CSV"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <Link
            to="/retailer/pos"
            className="px-5 py-2.5 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] font-bold rounded-full transition text-xs shadow-xs flex items-center gap-2"
          >
            <CreditCard className="w-4 h-4" /> Open POS Terminal
          </Link>
        </div>
      </div>

      {/* Overview Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-3.5 xl:gap-4">
        <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] p-4 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] flex items-center justify-center text-[#142344] dark:text-[#FFB020] shrink-0">
            <ShoppingCart className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-xl font-extrabold text-[#142344] dark:text-[#FAF3E3] leading-none tabular-nums">
              {totalCount}
            </div>
            <div className="text-xs text-[#556585] dark:text-[#98A7C4] font-medium mt-1 truncate">Total Purchases</div>
          </div>
        </div>

        <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] p-4 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-100/90 dark:bg-emerald-950/60 flex items-center justify-center text-emerald-700 dark:text-emerald-400 shrink-0">
            <ShieldCheck className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-xl font-extrabold text-emerald-800 dark:text-emerald-400 leading-none tabular-nums">
              {warrantyCount}
            </div>
            <div className="text-xs text-[#556585] dark:text-[#98A7C4] font-medium mt-1 truncate">Digital Warranties</div>
          </div>
        </div>

        <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] p-4 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] flex items-center justify-center text-[#142344] dark:text-[#FFB020] shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-xl font-extrabold text-[#142344] dark:text-[#FAF3E3] leading-none tabular-nums">
              {linkedCount}
            </div>
            <div className="text-xs text-[#556585] dark:text-[#98A7C4] font-medium mt-1 truncate">Linked Customers</div>
          </div>
        </div>

        <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] p-4 shadow-xs flex items-center gap-3.5 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-[#FEF4DA] dark:bg-amber-950/60 flex items-center justify-center text-[#8F5800] dark:text-[#FFB020] shrink-0">
            <Receipt className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="font-display text-xl font-extrabold text-[#8F5800] dark:text-[#FFB020] leading-none tabular-nums">
              {unclaimedCount}
            </div>
            <div className="text-xs text-[#556585] dark:text-[#98A7C4] font-medium mt-1 truncate">Unclaimed Cards</div>
          </div>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'ALL' as const, label: `All (${totalCount})` },
            { id: 'WARRANTY' as const, label: `Warranties (${warrantyCount})` },
            { id: 'BILL_ONLY' as const, label: `Bill Only (${billOnlyCount})` },
            { id: 'LINKED' as const, label: `Linked (${linkedCount})` },
            { id: 'UNCLAIMED' as const, label: `Unclaimed (${unclaimedCount})` },
          ].map((tab) => {
            const isActive = filterTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterTab(tab.id)}
                className={`px-4 py-1.5 rounded-full text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                  isActive
                    ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#0B152B] shadow-xs'
                    : 'bg-[#FAF3E3] dark:bg-[#101D38] text-[#36486B] dark:text-[#B8C4DC] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] border border-[#E0CFAF] dark:border-[#243966]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Search Input */}
        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 absolute left-3.5 top-2.5 text-[#7E8AA4]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search reference, serial, product..."
            className="w-full pl-10 pr-8 py-2 border border-[#D6C39E] dark:border-[#2E467A] rounded-full text-xs sm:text-sm"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch('')}
              className="absolute right-2.5 top-2.5 text-[#7E8AA4] hover:text-[#142344] dark:hover:text-[#FAF3E3] cursor-pointer"
              title="Clear search"
              aria-label="Clear search"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Essential-Details Purchases & Warranties Table */}
      <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs overflow-hidden">
        {loading ? (
          <TableSkeleton rows={6} columns={5} label="Loading purchases and warranties" />
        ) : filtered.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#556585] dark:text-[#FFB020] flex items-center justify-center mx-auto border border-[#DFCFAE] dark:border-[#2C4375]">
              <ShoppingCart className="w-6 h-6" />
            </div>
            <div className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">No records found</div>
            <p className="text-xs text-[#556585] dark:text-[#98A7C4] max-w-sm mx-auto">
              {search || filterTab !== 'ALL'
                ? 'No purchases match your current search query and filter criteria.'
                : 'No purchases have been registered yet. Open the POS billing terminal to record a sale.'}
            </p>
            {(search || filterTab !== 'ALL') && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setFilterTab('ALL');
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#0B152B] rounded-full transition cursor-pointer"
              >
                Reset Filters
              </button>
            )}
          </div>
        ) : (
          <div className="w-full overflow-x-auto">
            <table className="w-full table-fixed text-left border-collapse text-[#36486B] dark:text-[#C4CEDF]">
              <thead className="bg-[#EFE2C8]/90 dark:bg-[#16274B] text-[11px] font-bold uppercase tracking-[0.08em] text-[#36486B] dark:text-[#C4CEDF] border-b border-[#E0CFAF] dark:border-[#243966] select-none">
                <tr>
                  <th className="w-auto px-3 sm:px-4 xl:px-5 py-3.5">Product</th>
                  <th className="hidden md:table-cell md:w-[24%] lg:w-[22%] px-3 sm:px-4 xl:px-5 py-3.5">Customer</th>
                  <th className="hidden lg:table-cell lg:w-[13%] px-3 xl:px-4 py-3.5">Sale Date</th>
                  <th className="hidden sm:table-cell sm:w-[24%] md:w-[20%] lg:w-[18%] px-2.5 sm:px-3 xl:px-4 py-3.5">Warranty</th>
                  <th className="w-[92px] sm:w-[104px] xl:w-[114px] px-2 sm:px-3 xl:px-5 py-3.5 text-right">Actions</th>
                  <th className="hidden sm:table-cell w-10 xl:w-12 pr-3 xl:pr-5 py-3.5" aria-label="Open purchase details" />
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EADBC0] dark:divide-[#243966] text-xs">
                {filtered.map((p) => {
                  const hasWarranty = p.hasWarranty !== false;
                  const isDetailOpen = detailPurchase?.id === p.id;

                  return (
                    <tr
                      key={p.id}
                      role="button"
                      tabIndex={0}
                      onClick={() => setDetailPurchase(p)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setDetailPurchase(p);
                        }
                      }}
                      aria-label={`View full details for ${p.productName} (${p.purchaseReference})`}
                      className={`group cursor-pointer transition-colors focus:outline-none focus-visible:bg-[#F3E5C6] dark:focus-visible:bg-[#1B2D56] ${
                        isDetailOpen
                          ? 'bg-[#F3E5C6] dark:bg-[#1B2D56]'
                          : 'hover:bg-[#F3E5C6]/65 dark:hover:bg-[#16274B]/55'
                      }`}
                    >
                      {/* Product & Reference */}
                      <td className="px-3 sm:px-4 xl:px-5 py-3.5 sm:py-4 align-middle">
                        <div className="font-display font-bold text-sm text-[#142344] dark:text-[#FAF3E3] group-hover:text-[#142344] dark:group-hover:text-[#FFB020] transition-colors leading-snug truncate">
                          {p.productName}
                        </div>
                        <div className="text-[11px] font-mono text-[#556585] dark:text-[#98A7C4] mt-0.5 truncate">
                          {p.purchaseReference}
                        </div>
                        <div className="md:hidden text-[11px] text-[#556585] dark:text-[#98A7C4] truncate mt-1">
                          {p.customerEmail || 'Walk-in Buyer'}
                        </div>
                        <div className="lg:hidden flex flex-wrap items-center gap-1.5 mt-1.5">
                          <span className="text-[11px] font-semibold text-[#142344] dark:text-[#FAF3E3]">
                            {p.purchaseDate}
                          </span>
                          <span className="sm:hidden inline-flex items-center">
                            {hasWarranty ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                                <ShieldCheck className="w-3 h-3" /> Digital Warranty
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] border border-[#D6C39E] dark:border-[#2C4375]">
                                <ShieldAlert className="w-3 h-3" /> Bill Only
                              </span>
                            )}
                          </span>
                        </div>
                      </td>

                      {/* Customer */}
                      <td className="hidden md:table-cell px-3 sm:px-4 xl:px-5 py-4 align-middle">
                        {p.customerEmail ? (
                          <span
                            className="text-xs font-medium text-[#394A6D] dark:text-[#C4CEDF] block truncate"
                            title={p.customerEmail}
                          >
                            {p.customerEmail}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#556585] dark:text-[#98A7C4] bg-[#EFE2C8] dark:bg-[#1B2C52] px-2.5 py-0.5 rounded-full">
                            <User className="w-3 h-3 shrink-0" /> Walk-in Buyer
                          </span>
                        )}
                      </td>

                      {/* Sale Date */}
                      <td className="hidden lg:table-cell px-3 xl:px-4 py-4 align-middle text-xs font-semibold text-[#142344] dark:text-[#FAF3E3]">
                        {p.purchaseDate}
                      </td>

                      {/* Warranty Status */}
                      <td className="hidden sm:table-cell px-2.5 sm:px-3 xl:px-4 py-4 align-middle">
                        {hasWarranty ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100/90 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300/70 dark:border-emerald-800/60">
                            <ShieldCheck className="w-3 h-3 shrink-0" />
                            <span>Digital Warranty</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#C4CEDF] border border-[#D6C39E] dark:border-[#2C4375]">
                            <ShieldAlert className="w-3 h-3 shrink-0" />
                            <span>Bill Only</span>
                          </span>
                        )}
                      </td>

                      {/* Actions */}
                      <td
                        className="px-2 sm:px-3 xl:px-5 py-4 align-middle text-right"
                        onClick={(e) => e.stopPropagation()}
                        onKeyDown={(e) => e.stopPropagation()}
                      >
                        <div className="flex items-center justify-end gap-1.5">
                          {p.warranty?.qrToken ? (
                            <Link
                              to={`/verify/${p.warranty.qrToken}`}
                              className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-full bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] transition shadow-2xs"
                              title="Open public warranty verification page"
                            >
                              <QrCode className="w-3.5 h-3.5 shrink-0" /> Verify
                            </Link>
                          ) : p.billId ? (
                            <Link
                              to="/retailer/bills"
                              className="inline-flex items-center gap-1 text-[11px] sm:text-xs font-bold px-2.5 sm:px-3 py-1.5 rounded-full border border-[#D6C39E] dark:border-[#2C4375] bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] hover:bg-[#E7D5AE] dark:hover:bg-[#243966] transition"
                              title="View POS invoice receipt"
                            >
                              <Receipt className="w-3.5 h-3.5 shrink-0" /> Receipt
                            </Link>
                          ) : (
                            <span className="text-xs text-[#7E8AA4] dark:text-[#6679A3]">—</span>
                          )}
                        </div>
                      </td>

                      {/* Trailing Row Open Indicator */}
                      <td className="hidden sm:table-cell w-10 xl:w-12 pr-3 xl:pr-5 py-4 align-middle text-right">
                        <span
                          aria-hidden="true"
                          className={`inline-flex items-center justify-center w-7 h-7 rounded-full transition-all ${
                            isDetailOpen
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

        {/* Table Footer Summary Bar */}
        {!loading && filtered.length > 0 && (
          <div className="px-6 py-3.5 bg-[#EFE2C8]/65 dark:bg-[#16274B]/70 border-t border-[#E0CFAF] dark:border-[#243966] text-xs text-[#556585] dark:text-[#98A7C4] flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              Showing <span className="font-bold text-[#142344] dark:text-[#FAF3E3]">{filtered.length}</span> of{' '}
              <span className="font-bold text-[#142344] dark:text-[#FAF3E3]">{purchases.length}</span> registered purchase records
            </div>
            <div className="text-[11px] font-medium">
              Click any row to inspect serial number, sale details, and QR warranty certificate
            </div>
          </div>
        )}
      </div>

      {/* Centered Purchase & Warranty Details Dialog */}
      {detailPurchase && (
        <div
          className="fixed inset-0 z-40 flex items-center justify-center p-3 sm:p-5 bg-[#080F1E]/70 backdrop-blur-xs"
          onClick={() => setDetailPurchase(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${detailPurchase.productName} purchase details`}
            className="relative w-full max-w-xl max-h-[90dvh] bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] shadow-[0_24px_60px_-20px_rgba(20,35,68,0.45)] border border-[#E0CFAF] dark:border-[#2A4172] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Deep Navy Branded Header */}
            <div className="relative bg-[#142344] dark:bg-[#091122] px-6 py-6 border-b border-[#243966] text-[#FAF3E3] shrink-0 overflow-hidden">
              <NavyBannerDecor />
              <div className="relative z-10 flex items-start justify-between gap-3">
                <div className="flex items-center gap-4 min-w-0">
                  <div className="w-14 h-14 rounded-2xl bg-[#1D315C] ring-2 ring-[#FFB020]/55 flex items-center justify-center text-[#FFB020] shrink-0 shadow-lg">
                    {detailPurchase.hasWarranty !== false ? (
                      <ShieldCheck className="w-6 h-6" />
                    ) : (
                      <Receipt className="w-6 h-6" />
                    )}
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <h2 className="font-display text-lg sm:text-xl font-extrabold text-white tracking-tight leading-tight truncate">
                      {detailPurchase.productName}
                    </h2>
                    <div className="flex items-center gap-2 flex-wrap">
                      {detailPurchase.hasWarranty !== false ? (
                        <span className="inline-flex items-center gap-1 rounded-full border bg-emerald-500/20 text-emerald-300 border-emerald-400/35 px-2.5 py-0.5 text-[11px] font-bold">
                          Digital Warranty
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 rounded-full border bg-white/15 text-[#D2DCEB] border-white/25 px-2.5 py-0.5 text-[11px] font-bold">
                          Bill Only
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => copyToClipboard(detailPurchase.purchaseReference)}
                        className="inline-flex items-center gap-1 text-[11px] font-mono text-[#C7D4EC] hover:text-[#FFB020] transition cursor-pointer bg-white/10 px-2.5 py-0.5 rounded-full border border-white/15"
                        title="Copy purchase reference"
                      >
                        <span>Ref: {detailPurchase.purchaseReference}</span>
                        {copiedText === detailPurchase.purchaseReference ? (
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
                  onClick={() => setDetailPurchase(null)}
                  className="p-2 rounded-full text-[#C7D4EC] hover:text-[#142344] hover:bg-[#FFB020] bg-white/10 border border-white/15 transition cursor-pointer shrink-0"
                  aria-label="Close purchase details"
                  title="Close"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-6 space-y-5 text-sm">
              {/* Product & Sale Information */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Sale &amp; Product Details</span>
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                      <span>Brand &amp; model</span>
                    </div>
                    <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] mt-1">
                      {detailPurchase.productBrand || detailPurchase.productModel
                        ? `${detailPurchase.productBrand || ''} ${detailPurchase.productModel || ''}`.trim()
                        : '—'}
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                      <Receipt className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                      <span>Invoice &amp; channel</span>
                    </div>
                    <div className="text-xs font-mono font-bold text-[#142344] dark:text-[#FAF3E3] mt-1 flex items-center justify-between gap-2">
                      <span className="truncate">{detailPurchase.invoiceNumber}</span>
                      <span className="font-sans text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#FFB020] shrink-0">
                        {detailPurchase.billId ? 'POS Bill' : 'Direct Sale'}
                      </span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" />
                      <span>Sale date &amp; time</span>
                    </div>
                    <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] mt-1">
                      {detailPurchase.purchaseDate} · <span className="font-mono font-medium text-[#556585] dark:text-[#98A7C4]">{formatSaleTime(detailPurchase.createdAt)}</span>
                    </div>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#142344]/65 border border-[#E0CFAF] dark:border-[#243966]">
                    <div className="text-[11px] text-[#556585] dark:text-[#98A7C4]">Price &amp; quantity</div>
                    <div className="font-display text-sm font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1 tabular-nums">
                      {detailPurchase.unitPrice != null ? `Rs ${detailPurchase.unitPrice.toFixed(2)}` : '—'}
                      {detailPurchase.quantity ? (
                        <span className="text-xs font-medium text-[#556585] dark:text-[#98A7C4] ml-1.5">
                          × {detailPurchase.quantity}
                        </span>
                      ) : null}
                    </div>
                  </div>
                </div>
              </section>

              {/* Serial Number & Customer Ownership */}
              <section className="space-y-2.5">
                <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                  <span>Hardware Serial &amp; Customer Ownership</span>
                </h3>
                <div className="rounded-2xl border border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/70 dark:bg-[#142344]/65 p-4 space-y-3 text-xs">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[#556585] dark:text-[#98A7C4] inline-flex items-center gap-1.5">
                      <Barcode className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" /> Serial number
                    </span>
                    {detailPurchase.serialNumber ? (
                      <button
                        type="button"
                        onClick={() => copyToClipboard(detailPurchase.serialNumber!)}
                        className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold px-3 py-1 rounded-full bg-[#142344] dark:bg-[#1B2C52] text-[#FAF3E3] border border-[#243966] hover:bg-[#1E3361] transition cursor-pointer"
                        title="Click to copy serial number"
                      >
                        <span>{detailPurchase.serialNumber}</span>
                        {copiedText === detailPurchase.serialNumber ? (
                          <Check className="w-3 h-3 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-[#FFB020]" />
                        )}
                      </button>
                    ) : (
                      <span className="text-[#7E8AA4] dark:text-[#8B9DBB] italic">No serial recorded</span>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="text-[#556585] dark:text-[#98A7C4] inline-flex items-center gap-1.5">
                      <Mail className="w-3.5 h-3.5 text-[#D48A00] dark:text-[#FFB020]" /> Customer
                    </span>
                    <span className="font-bold text-[#142344] dark:text-[#FAF3E3] break-all text-right">
                      {detailPurchase.customerEmail || 'Walk-in Buyer'}
                    </span>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E0CFAF] dark:border-[#243966] flex-wrap">
                    <span className="text-[#556585] dark:text-[#98A7C4]">Ownership status</span>
                    {getLinkingBadge(detailPurchase.linkingStatus, detailPurchase.hasWarranty)}
                  </div>
                </div>
              </section>

              {/* Warranty Coverage & Scannable QR */}
              {detailPurchase.warranty && (
                <section className="space-y-2.5">
                  <h3 className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3] flex items-center gap-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
                    <span>Digital Warranty Certificate</span>
                  </h3>
                  <div className="rounded-2xl border border-[#E0CFAF] dark:border-[#243966] bg-[#F3E5C6]/70 dark:bg-[#142344]/65 p-4 space-y-4">
                    <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                      <span className="text-[#556585] dark:text-[#98A7C4] font-medium">Coverage period</span>
                      <span className="font-mono font-bold text-emerald-700 dark:text-emerald-400">
                        {detailPurchase.warranty.startDate} &rarr; {detailPurchase.warranty.expiryDate}
                      </span>
                    </div>

                    {detailPurchase.warranty.qrToken && (
                      <div className="pt-3 border-t border-[#E0CFAF] dark:border-[#243966] flex flex-col sm:flex-row items-center gap-4">
                        <div className="p-2.5 bg-white rounded-2xl border border-[#E0CFAF] shadow-2xs shrink-0">
                          <QRCodeSVG
                            value={`${window.location.origin}/verify/${detailPurchase.warranty.qrToken}`}
                            size={112}
                            level="H"
                            className="block"
                          />
                        </div>
                        <div className="space-y-1.5 text-center sm:text-left min-w-0 flex-1">
                          <div className="font-display text-xs font-bold text-[#142344] dark:text-[#FAF3E3]">
                            Public Verification QR Passport
                          </div>
                          <p className="text-[11px] text-[#556585] dark:text-[#98A7C4] leading-relaxed">
                            Scan with any smartphone camera to verify authenticity and active warranty coverage without exposing private contact details.
                          </p>
                          <div className="text-[10px] font-mono text-[#556585] dark:text-[#98A7C4] truncate">
                            Token: {detailPurchase.warranty.qrToken}
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                </section>
              )}
            </div>

            {/* Sticky Footer */}
            <div className="px-4 sm:px-6 py-3.5 sm:py-4 border-t border-[#E0CFAF] dark:border-[#243966] bg-[#EFE2C8]/85 dark:bg-[#16274B] flex flex-wrap items-center justify-between gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setDetailPurchase(null)}
                className="px-4 py-2 border border-[#D6C39E] dark:border-[#2C4375] bg-[#FAF3E3] dark:bg-[#101D38] text-[#142344] dark:text-[#FAF3E3] rounded-full text-xs font-bold hover:bg-[#E7D5AE] dark:hover:bg-[#1B2C52] transition cursor-pointer"
              >
                Close
              </button>
              <div className="flex items-center gap-2">
                {detailPurchase.warranty?.qrToken ? (
                  <Link
                    to={`/verify/${detailPurchase.warranty.qrToken}`}
                    className="px-4 py-2 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <span>Open Verification Page</span>
                    <ExternalLink className="w-3.5 h-3.5" />
                  </Link>
                ) : detailPurchase.billId ? (
                  <Link
                    to="/retailer/bills"
                    className="px-4 py-2 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] rounded-full text-xs font-bold transition inline-flex items-center gap-1.5 shadow-xs"
                  >
                    <Receipt className="w-3.5 h-3.5" />
                    <span>View Invoice Receipt</span>
                  </Link>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
