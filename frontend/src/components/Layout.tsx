import React, { useState } from 'react';
import { Outlet, Link, useLocation } from 'react-router-dom';
import { Navbar } from './Navbar';
import { Sidebar } from './Sidebar';
import { Footer } from './Footer';
import { ChatbotWidget } from './ChatbotWidget';
import { useAuth } from '../context/AuthContext';
import { AlertCircle, AlertTriangle } from 'lucide-react';

export const Layout: React.FC = () => {
  const { user } = useAuth();
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const location = useLocation();

  const isDashboardRoute = Boolean(
    user &&
    (location.pathname.startsWith('/admin') ||
     location.pathname.startsWith('/retailer') ||
     location.pathname.startsWith('/customer') ||
     location.pathname.startsWith('/notifications'))
  );

  const isLandingRoute = location.pathname === '/';
  const isAuthRoute =
    location.pathname === '/login' ||
    location.pathname === '/register' ||
    location.pathname === '/register/retailer' ||
    location.pathname === '/forgot-password' ||
    location.pathname === '/verify-email';

  return (
    <div className="min-h-[100dvh] overflow-x-clip flex flex-col bg-[#F3E5C6] dark:bg-[#080F1E] text-[#142344] dark:text-[#FAF3E3] transition-colors duration-200">
      <Navbar
        onToggleMobileNav={() => setMobileNavOpen((prev) => !prev)}
        mobileNavOpen={mobileNavOpen}
        isDashboardRoute={isDashboardRoute}
      />

      {/* Role / Status Alerts - Only shown on dashboard routes */}
      {isDashboardRoute && user && user.role === 'CUSTOMER' && !user.emailVerified && (
        <div className="bg-[#FFB020] text-[#142344] px-3 sm:px-4 py-2.5 text-xs sm:text-sm font-medium border-b border-[#D89112]">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1680px] mx-auto w-full">
            <div className="flex items-center gap-2">
              <AlertCircle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 text-[#142344]" />
              <span>
                Your email address is not yet verified. You must verify ownership to access and claim your digital warranties.
              </span>
            </div>
            <Link
              to="/verify-email"
              className="underline font-extrabold hover:opacity-80 shrink-0 self-end sm:self-auto"
            >
              Verify Now
            </Link>
          </div>
        </div>
      )}

      {isDashboardRoute && user && user.role === 'RETAILER' && user.retailerApprovalStatus === 'PENDING' && (
        <div className="bg-[#142344] text-[#FAF3E3] border-b border-[#243966] px-3 sm:px-4 py-2.5 text-xs sm:text-sm shadow-xs">
          <div className="max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1680px] mx-auto w-full flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFB020] shrink-0" />
            <span>
              <strong>Application Pending:</strong> Your retailer registration is currently under review by the platform administrator. Product creation and purchase registration will be unlocked once approved.
            </span>
          </div>
        </div>
      )}

      {isDashboardRoute && user && user.role === 'RETAILER' && user.retailerApprovalStatus === 'SUSPENDED' && (
        <div className="bg-rose-600 text-white px-3 sm:px-4 py-2.5 text-xs sm:text-sm">
          <div className="max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1680px] mx-auto w-full flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 sm:w-5 sm:h-5 shrink-0" />
            <span>
              <strong>Account Suspended:</strong> Your retailer business account has been suspended by the administrator. Operations are restricted.
            </span>
          </div>
        </div>
      )}

      {/* Main Body */}
      {isDashboardRoute ? (
        <div className="flex-1 flex max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1680px] w-full mx-auto min-w-0">
          <Sidebar
            mobileOpen={mobileNavOpen}
            onClose={() => setMobileNavOpen(false)}
          />
          <main className="flex-1 p-3.5 sm:p-6 lg:p-6 xl:p-8 2xl:p-10 overflow-x-hidden min-w-0">
            <Outlet />
          </main>
        </div>
      ) : isLandingRoute ? (
        <main className="flex-1 w-full min-w-0">
          <Outlet />
        </main>
      ) : isAuthRoute ? (
        <main className="min-h-[calc(100dvh-65px)] sm:min-h-[calc(100dvh-71px)] bg-linen-dots relative overflow-hidden flex items-center justify-center px-3.5 sm:px-6 lg:px-8 py-3 sm:py-4 min-w-0">
          <Outlet />
        </main>
      ) : (
        <main className="flex-1 bg-linen-dots relative overflow-hidden">
          <div className="max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1680px] w-full mx-auto px-3.5 sm:px-6 lg:px-8 py-6 sm:py-10 min-w-0 relative z-10">
            <Outlet />
          </div>
        </main>
      )}

      {!isDashboardRoute && <Footer />}
      <ChatbotWidget />
    </div>
  );
};
