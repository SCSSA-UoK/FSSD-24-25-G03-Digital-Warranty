import React from 'react';

interface SkeletonProps {
  className?: string;
  onNavy?: boolean;
}

/**
 * Base shimmer skeleton block calibrated to WarranTrack's Linen / Midnight Navy palette.
 */
export const Skeleton: React.FC<SkeletonProps> = ({ className = '', onNavy = false }) => (
  <div
    aria-hidden="true"
    className={`${onNavy ? 'skeleton-shimmer-on-navy' : 'skeleton-shimmer'} rounded-lg ${className}`}
  />
);

/**
 * Full application shell skeleton used while AuthContext validates the active session.
 */
export const AppShellSkeleton: React.FC = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Loading workspace"
    className="min-h-screen bg-[#F3E5C6] dark:bg-[#080F1E] flex flex-col"
  >
    {/* Top Navbar Skeleton */}
    <header className="h-16 sm:h-[70px] bg-[#FAF3E3] dark:bg-[#0C162B] border-b border-[#E0CFAF] dark:border-[#203460] px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
      <div className="flex items-center gap-3">
        <Skeleton className="w-9 h-9 rounded-xl" />
        <Skeleton className="w-32 h-5 rounded-md" />
      </div>
      <div className="flex items-center gap-3">
        <Skeleton className="w-9 h-9 rounded-full" />
        <Skeleton className="hidden md:block w-20 h-6 rounded-full" />
        <Skeleton className="w-9 h-9 rounded-full" />
        <div className="flex items-center gap-2">
          <Skeleton className="w-8 h-8 rounded-xl" />
          <div className="hidden sm:block space-y-1.5">
            <Skeleton className="w-24 h-3 rounded" />
            <Skeleton className="w-32 h-2.5 rounded" />
          </div>
        </div>
      </div>
    </header>

    {/* Body: Sidebar + Content */}
    <div className="flex-1 flex">
      <aside className="hidden lg:flex lg:w-60 xl:w-64 bg-[#FAF3E3] dark:bg-[#0C162B] border-r border-[#E0CFAF] dark:border-[#203460] p-4 flex-col gap-2.5 shrink-0">
        <Skeleton className="w-28 h-3.5 rounded mb-2" />
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <Skeleton key={i} className="w-full h-10 rounded-2xl" />
        ))}
      </aside>
      <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto w-full">
        <DashboardSkeleton kpiCount={4} />
      </main>
    </div>
    <span className="sr-only">Loading workspace...</span>
  </div>
);

/**
 * Dashboard page skeleton (Hero banner + KPI cards + 2-column content sections).
 */
export const DashboardSkeleton: React.FC<{ kpiCount?: number }> = ({ kpiCount = 4 }) => (
  <div role="status" aria-busy="true" aria-label="Loading dashboard" className="space-y-6">
    {/* Header / Hero Banner */}
    <div className="bg-[#142344] dark:bg-[#0C162B] rounded-3xl border border-[#243966] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
      <div className="space-y-2.5 flex-1">
        <Skeleton onNavy className="w-28 h-5 rounded-full" />
        <Skeleton onNavy className="w-64 max-w-full h-7 rounded-lg" />
        <Skeleton onNavy className="w-80 max-w-full h-4 rounded" />
      </div>
      <div className="flex items-center gap-2.5">
        <Skeleton onNavy className="w-32 h-10 rounded-xl" />
        <Skeleton onNavy className="w-28 h-10 rounded-xl" />
      </div>
    </div>

    {/* KPI Stat Cards */}
    <div
      className={`grid grid-cols-2 ${
        kpiCount >= 4 ? 'xl:grid-cols-4' : 'sm:grid-cols-3'
      } gap-3 sm:gap-4 xl:gap-5`}
    >
      {Array.from({ length: kpiCount }).map((_, idx) => (
        <div
          key={idx}
          className={`bg-[#FAF3E3] dark:bg-[#101D38] rounded-[20px] sm:rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] overflow-hidden flex flex-col justify-between min-w-0 ${
            kpiCount === 3 && idx === 2
              ? 'col-span-2 w-[calc(50%-0.375rem)] mx-auto sm:col-span-1 sm:w-full sm:mx-0'
              : ''
          }`}
        >
          {/* Top & Middle Body */}
          <div className="p-3 sm:p-4 pb-2 sm:pb-3 lg:px-4 lg:pt-3.5 lg:pb-2 xl:px-5 xl:pt-3.5 xl:pb-2 space-y-4 lg:space-y-2.5">
            <div className="flex items-start gap-2.5 sm:gap-3">
              <Skeleton className="w-9 h-9 min-[380px]:w-11 min-[380px]:h-11 sm:w-12 sm:h-12 lg:w-11 lg:h-11 rounded-xl sm:rounded-2xl shrink-0" />
              <div className="space-y-1.5 flex-1 min-w-0 pt-0.5">
                <Skeleton className="w-4/5 h-3.5 rounded" />
                <Skeleton className="w-3/5 h-2.5 rounded" />
              </div>
            </div>
            <div className="flex items-end justify-between min-h-[58px] min-[380px]:min-h-[68px] sm:min-h-[78px] lg:min-h-[64px]">
              <Skeleton className="w-16 h-9 sm:h-10 rounded-lg" />
              <Skeleton className="w-16 h-14 sm:w-20 sm:h-16 rounded-2xl" />
            </div>
          </div>

          {/* Bottom Footer Strip */}
          <div className="px-3 py-2 sm:px-4 sm:py-2.5 lg:py-2 border-t border-[#E0CFAF]/80 dark:border-[#243966] bg-[#F3E5C6]/45 dark:bg-[#0B152B]/50 flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 flex-1 min-w-0">
              <Skeleton className="w-3.5 h-3.5 rounded-full shrink-0" />
              <Skeleton className="w-24 sm:w-28 h-2.5 rounded" />
            </div>
            <Skeleton className="w-6 h-6 sm:w-7 sm:h-7 lg:w-6 lg:h-6 rounded-full shrink-0" />
          </div>
        </div>
      ))}
    </div>

    {/* Two-column Detail Panels */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {[0, 1].map((panel) => (
        <div
          key={panel}
          className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] p-5 space-y-4"
        >
          <div className="flex items-center justify-between pb-3 border-b border-[#E5D6B8] dark:border-[#243966]">
            <Skeleton className="w-36 h-4.5 rounded" />
            <Skeleton className="w-16 h-3.5 rounded" />
          </div>
          <div className="space-y-3">
            {[0, 1, 2, 3].map((row) => (
              <div key={row} className="flex items-center justify-between gap-3 py-1.5">
                <div className="flex items-center gap-3 flex-1 min-w-0">
                  <Skeleton className="w-9 h-9 rounded-xl shrink-0" />
                  <div className="space-y-1.5 flex-1">
                    <Skeleton className="w-3/5 h-3.5 rounded" />
                    <Skeleton className="w-2/5 h-3 rounded" />
                  </div>
                </div>
                <Skeleton className="w-16 h-6 rounded-full shrink-0" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
    <span className="sr-only">Loading dashboard...</span>
  </div>
);

/**
 * Profile page skeleton matching RetailerProfile / CustomerProfile layout.
 */
export const ProfilePageSkeleton: React.FC = () => (
  <div role="status" aria-busy="true" aria-label="Loading profile" className="max-w-5xl mx-auto space-y-6">
    <div className="flex items-center justify-between gap-4">
      <div className="space-y-2">
        <Skeleton className="w-56 h-7 rounded-lg" />
        <Skeleton className="w-80 max-w-full h-4 rounded" />
      </div>
      <Skeleton className="w-36 h-10 rounded-xl" />
    </div>

    {/* Hero Identity Card */}
    <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] overflow-hidden">
      <div className="bg-[#142344] dark:bg-[#091122] px-6 py-7 sm:px-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
          <Skeleton onNavy className="w-24 h-24 sm:w-28 sm:h-28 rounded-2xl shrink-0" />
          <div className="space-y-2.5">
            <div className="flex items-center gap-2">
              <Skeleton onNavy className="w-48 h-6 rounded-lg" />
              <Skeleton onNavy className="w-28 h-5 rounded-full" />
            </div>
            <Skeleton onNavy className="w-64 h-3.5 rounded" />
            <Skeleton onNavy className="w-40 h-3.5 rounded" />
          </div>
        </div>
        <div className="flex items-center gap-2.5">
          <Skeleton onNavy className="w-22 h-16 rounded-2xl" />
          <Skeleton onNavy className="w-22 h-16 rounded-2xl" />
          <Skeleton onNavy className="w-22 h-16 rounded-2xl" />
        </div>
      </div>
      <div className="px-6 py-3 flex items-center justify-between">
        <Skeleton className="w-36 h-3.5 rounded" />
        <Skeleton className="w-32 h-3.5 rounded" />
      </div>
    </div>

    {/* Full-width Store Info Card */}
    <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] p-6 space-y-4">
      <Skeleton className="w-48 h-5 rounded" />
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Skeleton className="h-18 rounded-2xl" />
        <Skeleton className="h-18 rounded-2xl" />
        <Skeleton className="h-18 rounded-2xl" />
      </div>
      <Skeleton className="h-16 rounded-2xl" />
    </div>

    {/* Paired 2-col row */}
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      {[0, 1].map((col) => (
        <div
          key={col}
          className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] p-6 space-y-4"
        >
          <Skeleton className="w-44 h-5 rounded" />
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-10 rounded-xl" />
          <Skeleton className="h-10 rounded-xl mt-2" />
        </div>
      ))}
    </div>
    <span className="sr-only">Loading profile...</span>
  </div>
);

/**
 * Table body skeleton for catalog, bills, purchases, customers, claims, and audit logs.
 */
export const TableSkeleton: React.FC<{
  rows?: number;
  columns?: number;
  label?: string;
}> = ({ rows = 6, columns = 6, label = 'Loading records' }) => (
  <div role="status" aria-busy="true" aria-label={label} className="w-full overflow-hidden">
    {/* Mobile 2-column stacked skeleton */}
    <div className="sm:hidden">
      <div className="px-3.5 py-3.5 bg-[#EFE2C8]/70 dark:bg-[#16274B]/70 border-b border-[#E0CFAF] dark:border-[#243966] grid grid-cols-[1fr_auto] gap-3">
        <Skeleton className="h-3 w-24 rounded" />
        <Skeleton className="h-3 w-14 rounded" />
      </div>
      <div className="divide-y divide-[#EADBC0] dark:divide-[#203460]">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="px-3.5 py-3.5 grid grid-cols-[1fr_auto] gap-3 items-center">
            <div className="space-y-1.5 min-w-0">
              <Skeleton className="h-3.5 w-3/4 rounded" />
              <Skeleton className="h-2.5 w-1/2 rounded" />
            </div>
            <Skeleton className="h-6 w-16 rounded-full shrink-0" />
          </div>
        ))}
      </div>
    </div>

    {/* Tablet / Desktop multi-column skeleton */}
    <div className="hidden sm:block">
      <div
        className="px-4 sm:px-5 py-3.5 bg-[#EFE2C8]/70 dark:bg-[#16274B]/70 border-b border-[#E0CFAF] dark:border-[#243966] grid gap-3 sm:gap-4"
        style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
      >
        {Array.from({ length: columns }).map((_, c) => (
          <Skeleton key={c} className="h-3 w-3/4 rounded" />
        ))}
      </div>
      <div className="divide-y divide-[#EADBC0] dark:divide-[#203460]">
        {Array.from({ length: rows }).map((_, r) => (
          <div
            key={r}
            className="px-4 sm:px-5 py-4 grid gap-3 sm:gap-4 items-center"
            style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          >
            {Array.from({ length: columns }).map((_, c) => (
              <div key={c} className="space-y-1.5 min-w-0">
                <Skeleton className={`h-3.5 rounded ${c === 0 ? 'w-5/6' : c === columns - 1 ? 'w-3/4 max-w-16 ml-auto' : 'w-3/4'}`} />
                {c === 0 && <Skeleton className="h-2.5 w-1/2 rounded" />}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
    <span className="sr-only">{label}...</span>
  </div>
);

/**
 * Card grid skeleton for Customer Warranties or POS Product Catalog tiles.
 */
export const CardGridSkeleton: React.FC<{
  count?: number;
  variant?: 'warranty' | 'pos';
  label?: string;
}> = ({ count = 6, variant = 'warranty', label = 'Loading items' }) => {
  if (variant === 'pos') {
    return (
      <div
        role="status"
        aria-busy="true"
        aria-label={label}
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4"
      >
        {Array.from({ length: count }).map((_, i) => (
          <div
            key={i}
            className="p-3.5 rounded-xl border border-[#E0CFAF] dark:border-[#263C6E] bg-[#FAF3E3] dark:bg-[#101D38] space-y-2.5"
          >
            <div className="flex items-start justify-between gap-2">
              <div className="space-y-1.5 flex-1">
                <Skeleton className="w-3/4 h-4 rounded" />
                <Skeleton className="w-1/2 h-3 rounded" />
              </div>
              <Skeleton className="w-14 h-5 rounded-full shrink-0" />
            </div>
            <div className="flex items-center justify-between pt-1">
              <Skeleton className="w-16 h-4 rounded" />
              <Skeleton className="w-20 h-7 rounded-lg" />
            </div>
          </div>
        ))}
        <span className="sr-only">{label}...</span>
      </div>
    );
  }

  return (
    <div
      role="status"
      aria-busy="true"
      aria-label={label}
      className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4 xl:gap-5"
    >
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] overflow-hidden"
        >
          <div className="bg-[#142344] dark:bg-[#0C162B] px-4 py-3.5 flex items-start justify-between gap-3">
            <div className="space-y-1.5 flex-1">
              <Skeleton onNavy className="w-20 h-3.5 rounded-full" />
              <Skeleton onNavy className="w-3/4 h-4.5 rounded" />
              <Skeleton onNavy className="w-1/2 h-3 rounded" />
            </div>
            <Skeleton onNavy className="w-14 h-5 rounded-full shrink-0" />
          </div>
          <div className="p-4 space-y-2.5">
            <div className="space-y-1.5">
              <div className="flex justify-between">
                <Skeleton className="w-24 h-3 rounded" />
                <Skeleton className="w-16 h-3 rounded" />
              </div>
              <Skeleton className="w-full h-1.5 rounded-full" />
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <Skeleton className="h-9 rounded-xl" />
              <Skeleton className="h-9 rounded-xl" />
            </div>
            <div className="flex items-center gap-2 pt-0.5">
              <Skeleton className="h-8 flex-1 rounded-xl" />
              <Skeleton className="h-8 w-24 rounded-xl" />
            </div>
          </div>
        </div>
      ))}
      <span className="sr-only">{label}...</span>
    </div>
  );
};

/**
 * Stacked list card skeleton for claims, notifications, and purchase linking lists.
 */
export const ListCardsSkeleton: React.FC<{
  count?: number;
  variant?: 'claim' | 'notification' | 'purchase';
  label?: string;
}> = ({ count = 4, variant = 'claim', label = 'Loading list' }) => (
  <div role="status" aria-busy="true" aria-label={label} className="space-y-3">
    {Array.from({ length: count }).map((_, i) => (
      <div
        key={i}
        className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#263C6E] p-4 sm:p-5 space-y-3"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3 flex-1 min-w-0">
            <Skeleton className={`${variant === 'notification' ? 'w-9 h-9 rounded-full' : 'w-10 h-10 rounded-xl'} shrink-0`} />
            <div className="space-y-2 flex-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <Skeleton className="w-44 max-w-full h-4 rounded" />
                <Skeleton className="w-20 h-5 rounded-full" />
              </div>
              <Skeleton className="w-4/5 h-3.5 rounded" />
              {variant !== 'notification' && <Skeleton className="w-2/5 h-3 rounded" />}
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Skeleton className="w-24 h-8 rounded-xl" />
            {variant === 'claim' && <Skeleton className="w-8 h-8 rounded-xl" />}
          </div>
        </div>
      </div>
    ))}
    <span className="sr-only">{label}...</span>
  </div>
);

/**
 * Public QR warranty verification card skeleton.
 */
export const PublicVerifySkeleton: React.FC = () => (
  <div
    role="status"
    aria-busy="true"
    aria-label="Validating warranty certificate"
    className="min-h-[100dvh] bg-[#F3E5C6] dark:bg-[#080F1E] bg-linen-dots flex items-center justify-center p-3 sm:p-4"
  >
    <div className="w-full max-w-xl mx-auto bg-[#FAF3E3] dark:bg-[#101D38] rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-xl overflow-hidden">
      <div className="bg-[#142344] dark:bg-[#080F1E] px-5 py-5 sm:px-7 sm:py-6 flex flex-col items-center gap-2 border-b border-[#243966]">
        <Skeleton onNavy className="w-28 h-5 rounded-full" />
        <Skeleton onNavy className="w-48 h-6 rounded-lg" />
        <Skeleton onNavy className="w-44 h-3 rounded" />
      </div>
      <div className="p-5 sm:px-7 sm:py-6 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 pb-4 border-b border-[#E5D6B8] dark:border-[#243966]">
          <div className="space-y-1.5">
            <Skeleton className="w-16 h-3 rounded" />
            <Skeleton className="w-3/4 h-4.5 rounded" />
            <Skeleton className="w-1/2 h-3 rounded" />
          </div>
          <div className="space-y-1.5">
            <Skeleton className="w-24 h-3 rounded" />
            <Skeleton className="w-2/3 h-4.5 rounded" />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3.5">
          <Skeleton className="h-16 rounded-xl" />
          <Skeleton className="h-16 rounded-xl" />
        </div>
        <Skeleton className="h-20 rounded-xl" />
        <Skeleton className="h-3 w-3/4 mx-auto rounded" />
      </div>
    </div>
    <span className="sr-only">Validating warranty verification token...</span>
  </div>
);
