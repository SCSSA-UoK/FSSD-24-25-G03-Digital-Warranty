import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { retailerApi } from '../../api';
import { RetailerAnalytics } from '../../types';
import { Package, ShoppingCart, ShieldCheck, ShieldAlert, ArrowRight, CreditCard, Receipt } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavyBannerDecor } from '../../components/GeometricDecor';

export const RetailerDashboard: React.FC = () => {
  const { user: _user } = useAuth();
  const [stats, setStats] = useState<RetailerAnalytics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        const data = await retailerApi.getAnalytics();
        setStats(data);
      } catch (err) {
        console.error('Failed to load retailer analytics', err);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  if (loading) {
    return (
      <div className="min-h-[50vh] flex items-center justify-center">
        <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-[#142344] dark:border-[#FFB020]"></div>
      </div>
    );
  }

  const statCards = [
    {
      title: 'Products in Catalog',
      value: stats?.totalProducts || 0,
      sub: `${stats?.activeProducts || 0} active for sale`,
      icon: Package,
      color: 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020]',
      to: '/retailer/products',
    },
    {
      title: 'Purchases Registered',
      value: stats?.totalPurchases || 0,
      sub: 'Total customer sales recorded',
      icon: ShoppingCart,
      color: 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300',
      to: '/retailer/purchases',
    },
    {
      title: 'Warranties Issued',
      value: stats?.totalWarranties || 0,
      sub: 'Digital warranty records',
      icon: ShieldCheck,
      color: 'bg-[#FFF1D2] dark:bg-[#2A2618] text-[#B87300] dark:text-[#FFB020]',
      to: '/retailer/purchases',
    },
    {
      title: 'Warranty Claims',
      value: stats?.totalClaims || 0,
      sub: `${stats?.pendingClaims || 0} requiring your review`,
      icon: ShieldAlert,
      color: 'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-400',
      to: '/retailer/claims',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
            Retailer Business Dashboard
          </h1>
          <p className="text-sm text-[#4D5F82] dark:text-[#B8C4DC]">
            Manage catalog products, customer purchases, warranties, and claims
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/retailer/pos"
            className="px-5 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center gap-2 text-sm shadow-xs hover:-translate-y-0.5"
          >
            <CreditCard className="w-4 h-4" /> Open POS Terminal
          </Link>
          <Link
            to="/retailer/bills"
            className="px-4 py-2.5 bg-[#FAF3E3] dark:bg-[#101D38] border border-[#D6C39E] dark:border-[#263C6E] text-[#142344] dark:text-[#FAF3E3] font-bold rounded-full hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition text-sm flex items-center gap-1.5"
          >
            <Receipt className="w-4 h-4 text-[#556585] dark:text-[#FFB020]" /> Invoices
          </Link>
        </div>
      </div>

      {/* Grid of Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-4 xl:gap-5">
        {statCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.title}
              to={card.to}
              className="bg-[#FAF3E3] dark:bg-[#101D38] p-5 rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs hover:border-[#142344]/40 dark:hover:border-[#FFB020]/60 hover:-translate-y-0.5 transition-all flex items-start justify-between min-w-0"
            >
              <div className="min-w-0 pr-2">
                <span className="text-xs font-bold text-[#556585] dark:text-[#98A7C4] uppercase tracking-wider block truncate">{card.title}</span>
                <div className="font-display text-3xl font-extrabold text-[#142344] dark:text-[#FAF3E3] mt-1">{card.value}</div>
                <div className="text-xs text-[#556585] dark:text-[#98A7C4] mt-1 truncate">{card.sub}</div>
              </div>
              <div className={`p-3 rounded-2xl shrink-0 ${card.color}`}>
                <Icon className="w-5 h-5 xl:w-6 xl:h-6" />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Quick Action Banner */}
      <div className="relative overflow-hidden bg-[#142344] dark:bg-[#15274D] text-[#FAF3E3] rounded-3xl p-6 sm:p-8 shadow-md border border-[#243966] dark:border-[#FFB020]/35 flex flex-col md:flex-row items-center justify-between gap-5 xl:gap-6">
        <NavyBannerDecor />
        <div className="relative z-10 space-y-1.5 text-center md:text-left">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1F3566] text-xs font-bold text-[#FFB020] mb-1">
            <CreditCard className="w-3.5 h-3.5" /> Point of Sale &amp; Checkout
          </div>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold tracking-tight">
            Ring up customer sales &amp; issue instant warranties
          </h3>
          <p className="text-sm text-[#C4CEDF] max-w-xl">
            Use the POS Billing Terminal to add single or multiple products (with or without warranty), compute taxes, print customer receipts, and automatically issue verifiable digital warranty cards.
          </p>
        </div>
        <div className="relative z-10 flex flex-col sm:flex-row items-center gap-3 shrink-0">
          <Link
            to="/retailer/pos"
            className="px-6 py-3 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all shadow-md hover:-translate-y-0.5 flex items-center gap-2 text-sm"
          >
            Launch POS Terminal <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    </div>
  );
};
