import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { retailerApi } from '../../api';
import { RetailerAnalytics } from '../../types';
import { Package, ShoppingCart, ShieldCheck, ShieldAlert, ArrowRight, CreditCard, Receipt } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { NavyBannerDecor } from '../../components/GeometricDecor';
import { DashboardSkeleton } from '../../components/Skeleton';
import { DashboardSummaryCard } from '../../components/DashboardSummaryCard';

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
    return <DashboardSkeleton kpiCount={4} />;
  }

  const statCards = [
    {
      title: 'Products in Catalog',
      description: 'Available products in your catalog',
      value: stats?.totalProducts || 0,
      footerText: `${stats?.activeProducts || 0} active for sale`,
      icon: Package,
      illustration: 'products' as const,
      accent: 'navy' as const,
      to: '/retailer/products',
    },
    {
      title: 'Purchases Registered',
      description: 'Total customer purchases',
      value: stats?.totalPurchases || 0,
      footerText: 'Total customer sales recorded',
      icon: ShoppingCart,
      illustration: 'purchases' as const,
      accent: 'steel' as const,
      to: '/retailer/purchases',
    },
    {
      title: 'Warranties Issued',
      description: 'Digital warranties created',
      value: stats?.totalWarranties || 0,
      footerText: 'Digital warranty records',
      icon: ShieldCheck,
      illustration: 'warranty' as const,
      accent: 'amber' as const,
      to: '/retailer/purchases',
    },
    {
      title: 'Warranty Claims',
      description: 'Customer claims submitted',
      value: stats?.totalClaims || 0,
      footerBadge: stats?.pendingClaims || 0,
      footerText: 'requiring your review',
      icon: ShieldAlert,
      illustration: 'claims' as const,
      accent: 'ochre' as const,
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
      <div className="grid grid-cols-2 lg:grid-cols-2 xl:grid-cols-4 gap-3 sm:gap-4 xl:gap-5">
        {statCards.map((card) => (
          <DashboardSummaryCard
            key={card.title}
            title={card.title}
            description={card.description}
            value={card.value}
            footerText={card.footerText}
            footerBadge={card.footerBadge}
            icon={card.icon}
            illustration={card.illustration}
            accent={card.accent}
            to={card.to}
          />
        ))}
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
