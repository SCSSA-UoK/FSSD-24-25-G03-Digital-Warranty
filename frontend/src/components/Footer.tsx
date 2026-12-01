import React from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, ArrowUpRight, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const Footer: React.FC = () => {
  const { user } = useAuth();

  const getDashboardRoute = () => {
    if (!user) return '/login';
    if (user.role === 'ADMIN') return '/admin';
    if (user.role === 'RETAILER') return '/retailer';
    return '/customer';
  };

  return (
    <footer className="relative bg-[#142344] dark:bg-[#091122] text-[#FAF3E3] border-t border-[#223562] overflow-hidden">
      {/* Subtle geometric footer accent */}
      <div
        className="pointer-events-none select-none absolute -top-16 -right-16 w-48 h-48 rounded-full border-[16px] border-[#FFB020]/15"
        aria-hidden="true"
      />
      <div
        className="pointer-events-none select-none absolute -bottom-12 -left-12 w-36 h-36 rounded-full bg-[#FFB020]/10"
        aria-hidden="true"
      />

      <div className="relative max-w-7xl xl:max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 sm:gap-10 pb-10 border-b border-[#253A6B]">
          {/* Brand Column */}
          <div className="sm:col-span-2 lg:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-2xl bg-[#FAF3E3] text-[#142344] flex items-center justify-center shadow-xs group-hover:scale-105 transition-transform">
                <ShieldCheck className="w-5 h-5 text-[#142344]" />
              </div>
              <span className="font-display text-lg font-extrabold tracking-[0.14em] uppercase text-[#FAF3E3]">
                WARRAN<span className="text-[#FFB020]">TRACK</span>
              </span>
            </Link>
            <p className="text-sm text-[#C4CEDF] leading-relaxed max-w-sm">
              Centralized digital warranty ledger connecting shoppers, verified retailers, and
              service workflows with tamper-evident QR passes and transparent claim auditing.
            </p>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#1B2F5B] border border-[#2B4378] text-xs font-semibold text-[#FAF3E3]">
              <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
              <span>Paperless After-Sales Protection</span>
            </div>
          </div>

          {/* Platform Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB020]">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm text-[#D6DFEE]">
              <li>
                <Link to="/" className="hover:text-[#FFB020] transition-colors">
                  Overview
                </Link>
              </li>
              <li>
                <a href="/#capabilities" className="hover:text-[#FFB020] transition-colors">
                  Capabilities
                </a>
              </li>
              <li>
                <a href="/#how-it-works" className="hover:text-[#FFB020] transition-colors">
                  How It Works
                </a>
              </li>
              <li>
                <a href="/#reviews" className="hover:text-[#FFB020] transition-colors">
                  Reviews
                </a>
              </li>
            </ul>
          </div>

          {/* Account Links */}
          <div className="lg:col-span-2 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB020]">
              Account
            </h4>
            <ul className="space-y-2.5 text-sm text-[#D6DFEE]">
              {user ? (
                <>
                  <li>
                    <Link
                      to={getDashboardRoute()}
                      className="inline-flex items-center gap-1 hover:text-[#FFB020] transition-colors"
                    >
                      <span>Dashboard</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </Link>
                  </li>
                  <li>
                    <Link to="/notifications" className="hover:text-[#FFB020] transition-colors">
                      Notifications
                    </Link>
                  </li>
                  {user.role !== 'ADMIN' && (
                    <li>
                      <Link
                        to={user.role === 'RETAILER' ? '/retailer/profile' : '/customer/profile'}
                        className="hover:text-[#FFB020] transition-colors"
                      >
                        My Profile
                      </Link>
                    </li>
                  )}
                </>
              ) : (
                <>
                  <li>
                    <Link to="/login" className="hover:text-[#FFB020] transition-colors">
                      Sign In
                    </Link>
                  </li>
                  <li>
                    <Link to="/register" className="hover:text-[#FFB020] transition-colors">
                      Customer Sign Up
                    </Link>
                  </li>
                  <li>
                    <Link to="/register/retailer" className="hover:text-[#FFB020] transition-colors">
                      Retailer Portal
                    </Link>
                  </li>
                  <li>
                    <Link to="/forgot-password" className="hover:text-[#FFB020] transition-colors">
                      Reset Password
                    </Link>
                  </li>
                </>
              )}
            </ul>
          </div>

          {/* Trust Highlights */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-[0.14em] text-[#FFB020]">
              Built For Trust
            </h4>
            <ul className="space-y-2.5 text-xs sm:text-sm text-[#D6DFEE]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
                <span>Cryptographic QR verification tokens</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
                <span>Universal multi-retailer warranty vault</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="w-4 h-4 text-[#FFB020] shrink-0 mt-0.5" />
                <span>Audited end-to-end claim lifecycle</span>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="pt-6 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#9FB0CC]">
          <div className="flex items-center gap-2">
            <span>&copy; {new Date().getFullYear()} WarranTrack Platform.</span>
            <span className="w-1 h-1 rounded-full bg-[#FFB020]" />
            <span>All rights reserved.</span>
          </div>
          <div>Linen, Navy &amp; Amber Editorial Warranty Ledger</div>
        </div>
      </div>
    </footer>
  );
};
