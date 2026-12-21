import React, { useEffect, useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationContext';
import { getAccessibleImageUrl } from '../utils/imageUrl';
import { SITE_TRANSLATIONS } from '../utils/siteI18n';
import { LanguageSwitcher } from './LanguageSwitcher';
import {
  LayoutDashboard,
  Store,
  Users,
  FileText,
  Package,
  ShoppingCart,
  ShieldAlert,
  Building2,
  ShieldCheck,
  Send,
  Link2,
  Bell,
  CreditCard,
  Receipt,
  User,
  History,
  X,
  LogOut,
  Crown,
} from 'lucide-react';

interface SidebarProps {
  mobileOpen?: boolean;
  onClose?: () => void;
}

export const Sidebar: React.FC<SidebarProps> = ({ mobileOpen = false, onClose }) => {
  const { user, logout } = useAuth();
  const { lang, setLang } = useLanguage();
  const tCustNav = SITE_TRANSLATIONS[lang].nav.customerLinks;
  const { unreadCount } = useNotifications();
  const location = useLocation();
  const [avatarError, setAvatarError] = useState(false);

  useEffect(() => {
    setAvatarError(false);
  }, [user?.profilePictureUrl]);

  // Close mobile drawer whenever location changes
  useEffect(() => {
    if (mobileOpen && onClose) {
      onClose();
    }
  }, [location.pathname]);

  // Close mobile drawer on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && mobileOpen && onClose) {
        onClose();
      }
    };
    if (mobileOpen) {
      document.addEventListener('keydown', handleKeyDown);
      document.body.style.overflow = 'hidden';
    }
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.body.style.overflow = '';
    };
  }, [mobileOpen, onClose]);

  if (!user) return null;

  const adminLinks = [
    { to: '/admin', label: 'Platform Dashboard', icon: LayoutDashboard },
    { to: '/admin/retailers', label: 'Retailer Approvals', icon: Store },
    { to: '/admin/customers', label: 'Registered Customers', icon: Users },
    { to: '/admin/claims', label: 'Platform Claims', icon: FileText },
    { to: '/admin/audit-logs', label: 'Security & Audit Logs', icon: History },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ];

  const retailerLinks = [
    { to: '/retailer', label: 'Dashboard', icon: LayoutDashboard },
    { to: '/retailer/pos', label: 'POS Billing Terminal', icon: CreditCard },
    { to: '/retailer/bills', label: 'Invoices & Receipts', icon: Receipt },
    { to: '/retailer/products', label: 'Products & Policies', icon: Package },
    { to: '/retailer/purchases', label: 'Purchases & Warranties', icon: ShoppingCart },
    { to: '/retailer/claims', label: 'Claims & Service', icon: ShieldAlert },
    { to: '/retailer/profile', label: 'Business Profile', icon: Building2 },
    { to: '/retailer/subscription', label: 'Plans & Billing', icon: Crown },
    { to: '/notifications', label: 'Notifications', icon: Bell },
  ];

  const customerLinks = [
    { to: '/customer', label: tCustNav.dashboard, icon: LayoutDashboard },
    { to: '/customer/warranties', label: tCustNav.warranties, icon: ShieldCheck },
    { to: '/customer/find-purchases', label: tCustNav.findPurchases, icon: Link2 },
    { to: '/customer/submit-claim', label: tCustNav.submitClaim, icon: Send },
    { to: '/customer/claims', label: tCustNav.claims, icon: FileText },
    { to: '/notifications', label: tCustNav.notifications, icon: Bell },
    { to: '/customer/profile', label: tCustNav.profile, icon: User },
  ];

  const links =
    user.role === 'ADMIN'
      ? adminLinks
      : user.role === 'RETAILER'
      ? retailerLinks
      : customerLinks;

  const renderNavItems = () => (
    <div className="space-y-1.5">
      <div className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#556585] dark:text-[#98A7C4] px-2.5 xl:px-3 py-1.5 xl:py-2 flex items-center gap-2">
        <span className="w-1.5 h-1.5 rounded-full bg-[#FFB020]" />
        <span>{user.role} Navigation</span>
      </div>
      {links.map((link) => {
        const Icon = link.icon;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            end={link.to === '/admin' || link.to === '/retailer' || link.to === '/customer'}
            onClick={() => {
              if (onClose) onClose();
            }}
            className={({ isActive }) =>
              `flex items-center gap-2.5 xl:gap-3 px-3 py-2 xl:py-2.5 rounded-2xl text-xs xl:text-sm font-semibold transition-all ${
                isActive
                  ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#0B152B] font-bold shadow-xs'
                  : 'text-[#36486B] dark:text-[#C4CEDF] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] hover:text-[#142344] dark:hover:text-[#FAF3E3]'
              }`
            }
          >
            {({ isActive }) => (
              <>
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-[#FFB020] dark:text-[#0B152B]' : ''}`} />
                <span className="flex-1 truncate">{link.label}</span>
                {link.to === '/notifications' && unreadCount > 0 && (
                  <span
                    className={`text-[10px] font-extrabold px-1.5 py-0.5 rounded-full shadow-xs ${
                      isActive
                        ? 'bg-[#FFB020] text-[#142344] dark:bg-[#0B152B] dark:text-[#FFB020]'
                        : 'bg-[#FFB020] text-[#142344]'
                    }`}
                  >
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </>
            )}
          </NavLink>
        );
      })}
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar (>= 1024px) */}
      <aside className="hidden lg:flex lg:w-60 xl:w-64 bg-[#FAF3E3] dark:bg-[#0C162B] border-r border-[#E0CFAF] dark:border-[#203460] sticky top-[70px] h-[calc(100dvh-70px)] overflow-y-auto flex-col lg:p-3.5 xl:p-4 shrink-0 transition-colors">
        {renderNavItems()}
      </aside>

      {/* Mobile Slide-Over Drawer (< 1024px) */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-[#080F1E]/75 backdrop-blur-xs transition-opacity duration-200"
            onClick={onClose}
            aria-hidden="true"
          />

          {/* Drawer Content */}
          <div className="relative w-72 max-w-[85vw] bg-[#FAF3E3] dark:bg-[#0C162B] border-r border-[#E0CFAF] dark:border-[#203460] h-[100dvh] flex flex-col p-4 shadow-2xl z-10 transition-transform duration-300 ease-in-out">
            {/* Drawer Header */}
            <div className="flex items-center justify-between pb-3 mb-3 border-b border-[#E0CFAF] dark:border-[#243966]">
              <div className="flex items-center gap-2.5">
                <div className="bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] p-1.5 rounded-xl shadow-xs border border-[#243966]">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-display font-extrabold text-sm tracking-wider uppercase text-[#142344] dark:text-[#FAF3E3] leading-tight">
                    WarranTrack
                  </div>
                  <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] capitalize">
                    {user.role?.toLowerCase()} Portal
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-lg text-[#556585] hover:text-[#142344] dark:hover:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer"
                aria-label="Close navigation menu"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* User Quick Info */}
            <div className="p-3 mb-3 bg-[#EFE2C8] dark:bg-[#101D38] rounded-2xl border border-[#E0CFAF] dark:border-[#243966] flex items-center gap-3">
              <div className="w-9 h-9 rounded-xl bg-[#142344] dark:bg-[#1B2C52] border border-[#243966] flex items-center justify-center text-[#FFB020] font-bold text-xs shrink-0 overflow-hidden">
                {user.profilePictureUrl && !avatarError ? (
                  <img
                    src={getAccessibleImageUrl(user.profilePictureUrl)}
                    alt={user.name}
                    onError={() => setAvatarError(true)}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <User className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0">
                <div className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] truncate">
                  {user.name}
                </div>
                <div className="text-[11px] text-[#556585] dark:text-[#98A7C4] truncate">
                  {user.email}
                </div>
              </div>
            </div>

            {/* Mobile Language Switcher */}
            <div className="mb-3 px-2.5 py-2 rounded-2xl bg-[#F3E5C6]/70 dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#243966] flex items-center justify-between gap-2 sm:hidden">
              <span className="text-[11px] font-bold text-[#556585] dark:text-[#98A7C4]">Language</span>
              <LanguageSwitcher lang={lang} onChange={setLang} variant="surface" />
            </div>

            {/* Scrollable Navigation Items */}
            <div className="flex-1 overflow-y-auto pr-1">
              {renderNavItems()}
            </div>

            {/* Drawer Footer with Logout */}
            <div className="pt-3 border-t border-[#E0CFAF] dark:border-[#243966] mt-2">
              <button
                type="button"
                onClick={() => {
                  if (onClose) onClose();
                  logout();
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 transition cursor-pointer"
              >
                <LogOut className="w-4 h-4" />
                <span>Log out</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
