import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useLanguage } from '../context/LanguageContext';
import { useNotifications } from '../context/NotificationContext';
import { ThemeToggle } from './ThemeToggle';
import { LanguageSwitcher } from './LanguageSwitcher';
import { SITE_TRANSLATIONS } from '../utils/siteI18n';
import {
  ShieldCheck,
  Bell,
  LogOut,
  CheckCircle2,
  CheckCheck,
  User as UserIcon,
  ChevronRight,
  Clock,
  Inbox,
  Menu,
  X,
  LayoutDashboard,
} from 'lucide-react';
import { NotificationItem } from '../types';
import { getNotificationTargetRoute, getNotificationMeta, formatNotificationTime } from '../utils/notificationUtils';
import { getAccessibleImageUrl } from '../utils/imageUrl';

interface NavbarProps {
  onToggleMobileNav?: () => void;
  mobileNavOpen?: boolean;
  isDashboardRoute?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({
  onToggleMobileNav,
  mobileNavOpen,
  isDashboardRoute = false,
}) => {
  const { user, logout } = useAuth();
  const { lang, setLang } = useLanguage();
  const tNav = SITE_TRANSLATIONS[lang].nav;
  const { notifications, unreadCount, markAsRead, markAllAsRead } = useNotifications();
  const [showNotifications, setShowNotifications] = useState(false);
  const [publicMenuOpen, setPublicMenuOpen] = useState(false);
  const [filterMode, setFilterMode] = useState<'ALL' | 'UNREAD'>('ALL');
  const [markingAll, setMarkingAll] = useState(false);
  const [avatarLoadError, setAvatarLoadError] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setAvatarLoadError(false);
  }, [user?.profilePictureUrl]);
  const navigate = useNavigate();
  const location = useLocation();

  const getHomeRoute = () => {
    if (!user) return '/';
    if (user.role === 'ADMIN') return '/admin';
    if (user.role === 'RETAILER') return '/retailer';
    return '/customer';
  };

  // Close mobile public menu on route change
  useEffect(() => {
    setPublicMenuOpen(false);
  }, [location.pathname, location.hash]);

  // Click-outside and Escape key listener to close popovers/menus
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent | TouchEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setShowNotifications(false);
        setPublicMenuOpen(false);
      }
    };

    if (showNotifications || publicMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside);
      document.addEventListener('touchstart', handleClickOutside);
      document.addEventListener('keydown', handleKeyDown);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('touchstart', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [showNotifications, publicMenuOpen]);

  const handleNotificationClick = async (n: NotificationItem) => {
    const isUnread = !Boolean(n.isRead === true || n.read === true);
    if (isUnread) {
      await markAsRead(n.id);
    }
    setShowNotifications(false);
    const targetRoute = getNotificationTargetRoute(n, user?.role);
    navigate(targetRoute);
  };

  const handleMarkAllAsRead = async () => {
    try {
      setMarkingAll(true);
      await markAllAsRead();
    } finally {
      setMarkingAll(false);
    }
  };

  const displayedNotifications = filterMode === 'UNREAD'
    ? notifications.filter((n) => !Boolean(n.isRead === true || n.read === true))
    : notifications;

  const getRoleBadge = (role?: string) => {
    switch (role) {
      case 'ADMIN':
        return (
          <span className="bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] text-xs font-bold px-3 py-1 rounded-full tracking-wide">
            {tNav.roleAdmin}
          </span>
        );
      case 'RETAILER':
        return (
          <span className="bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#D6C39E] dark:border-[#2C4375] text-xs font-bold px-3 py-1 rounded-full tracking-wide">
            {tNav.roleRetailer}
          </span>
        );
      case 'CUSTOMER':
        return (
          <span className="bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] border border-[#D6C39E] dark:border-[#2C4375] text-xs font-bold px-3 py-1 rounded-full tracking-wide">
            {tNav.roleCustomer}
          </span>
        );
      default:
        return null;
    }
  };

  const isLanding = location.pathname === '/';

  return (
    <header className="bg-[#FAF3E3]/95 dark:bg-[#080F1E]/95 border-b border-[#E0CFAF] dark:border-[#203460] sticky top-0 z-30 transition-colors backdrop-blur-sm">
      <div className="max-w-7xl xl:max-w-[1440px] 2xl:max-w-[1680px] mx-auto px-3 sm:px-6 lg:px-8 2xl:px-10 h-16 sm:h-[70px] flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile Nav Hamburger + Brand */}
        <div className="flex items-center gap-1.5 sm:gap-3 min-w-0">
          {user && isDashboardRoute ? (
            <button
              type="button"
              onClick={onToggleMobileNav}
              className="lg:hidden p-2 -ml-1 rounded-xl text-[#142344] dark:text-[#F3E5C6] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer shrink-0"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileNavOpen}
            >
              <Menu className="w-5 h-5" />
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setPublicMenuOpen((prev) => !prev)}
              className="md:hidden p-2 -ml-1 rounded-xl text-[#142344] dark:text-[#F3E5C6] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition cursor-pointer shrink-0"
              aria-label="Toggle site navigation"
              aria-expanded={publicMenuOpen}
            >
              {publicMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}

          <Link to={getHomeRoute()} className="flex items-center gap-2 sm:gap-2.5 group transition min-w-0">
            <div className="relative bg-[#142344] dark:bg-[#1B2C52] text-[#FAF3E3] p-1.5 sm:p-2 rounded-xl sm:rounded-2xl shrink-0 shadow-xs border border-[#243966] group-hover:-translate-y-0.5 transition-transform">
              <ShieldCheck className="w-4 h-4 sm:w-5 sm:h-5 text-[#FFB020]" />
              <span className="absolute -top-0.5 -right-0.5 w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#FFB020] ring-2 ring-[#FAF3E3] dark:ring-[#0D182E]" />
            </div>
            <span className="font-display text-sm sm:text-lg tracking-[0.1em] sm:tracking-[0.14em] uppercase text-[#142344] dark:text-[#FAF3E3] font-extrabold truncate">
              WARRAN<span className="text-[#D48A00] dark:text-[#FFB020]">TRACK</span>
            </span>
          </Link>
        </div>

        {/* Center: Minimal Editorial Links on Public Pages */}
        {!isDashboardRoute && (
          <nav
            aria-label="Primary"
            className="hidden md:flex items-center gap-6 lg:gap-7 text-sm font-semibold text-[#36486B] dark:text-[#CBD5E8]"
          >
            <a
              href={isLanding ? '#capabilities' : '/#capabilities'}
              className="relative py-1 hover:text-[#142344] dark:hover:text-[#FAF3E3] transition-colors group whitespace-nowrap"
            >
              <span>{tNav.capabilities}</span>
              <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FFB020] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            </a>
            <a
              href={isLanding ? '#how-it-works' : '/#how-it-works'}
              className="relative py-1 hover:text-[#142344] dark:hover:text-[#FAF3E3] transition-colors group whitespace-nowrap"
            >
              <span>{tNav.howItWorks}</span>
              <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FFB020] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            </a>
            <a
              href={isLanding ? '#pricing' : '/#pricing'}
              className="relative py-1 hover:text-[#142344] dark:hover:text-[#FAF3E3] transition-colors group whitespace-nowrap"
            >
              <span>{tNav.pricing}</span>
              <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FFB020] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            </a>
            <a
              href={isLanding ? '#reviews' : '/#reviews'}
              className="relative py-1 hover:text-[#142344] dark:hover:text-[#FAF3E3] transition-colors group whitespace-nowrap"
            >
              <span>{tNav.reviews}</span>
              <span className="absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FFB020] rounded-full scale-x-0 group-hover:scale-x-100 transition-transform origin-left" />
            </a>
            <Link
              to="/register/retailer"
              className={`relative py-1 transition-colors group whitespace-nowrap ${
                location.pathname === '/register/retailer'
                  ? 'text-[#142344] dark:text-[#FAF3E3]'
                  : 'hover:text-[#142344] dark:hover:text-[#FAF3E3]'
              }`}
            >
              <span>{tNav.forRetailers}</span>
              <span
                className={`absolute left-0 right-0 -bottom-0.5 h-0.5 bg-[#FFB020] rounded-full transition-transform origin-left ${
                  location.pathname === '/register/retailer'
                    ? 'scale-x-100'
                    : 'scale-x-0 group-hover:scale-x-100'
                }`}
              />
            </Link>
          </nav>
        )}

        {/* Right Nav */}
        <div className="flex items-center gap-1.5 sm:gap-2.5 shrink-0">
          <div className="hidden sm:inline-flex">
            <LanguageSwitcher lang={lang} onChange={setLang} variant="surface" />
          </div>
          <ThemeToggle />

          {user ? (
            <>
              {!isDashboardRoute && (
                <Link
                  to={getHomeRoute()}
                  className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-[#142344] bg-[#FFB020] hover:bg-[#EDA012] rounded-full shadow-xs hover:-translate-y-0.5 transition-all whitespace-nowrap"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>{tNav.goToDashboard}</span>
                </Link>
              )}

              <div className="hidden md:inline-flex">
                {getRoleBadge(user.role)}
              </div>

              {/* Notifications Popover Container */}
              <div className="relative" ref={popoverRef}>
                <button
                  type="button"
                  onClick={() => setShowNotifications(!showNotifications)}
                  aria-expanded={showNotifications}
                  aria-label="Toggle notifications menu"
                  className={`relative p-2 rounded-full transition cursor-pointer ${
                    showNotifications
                      ? 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] ring-2 ring-[#FFB020]/50'
                      : 'text-[#36486B] hover:text-[#142344] dark:text-[#B8C4DC] dark:hover:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52]'
                  }`}
                  title="Notifications"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 bg-[#FFB020] text-[#142344] text-[10px] font-extrabold px-1.5 min-w-4 h-4 rounded-full flex items-center justify-center ring-2 ring-[#FAF3E3] dark:ring-[#0D182E] shadow-xs">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </button>

                {/* Notifications Dropdown Panel */}
                {showNotifications && (
                  <div className="fixed sm:absolute right-2 sm:right-0 left-2 sm:left-auto top-16 sm:top-auto mt-2 sm:w-[420px] max-w-[calc(100vw-1rem)] max-h-[calc(100dvh-5rem)] flex flex-col bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl shadow-2xl border border-[#E0CFAF] dark:border-[#2A4172] py-0 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                    {/* Header */}
                    <div className="p-4 bg-[#EFE2C8] dark:bg-[#16274B] border-b border-[#E0CFAF] dark:border-[#2A4172] flex flex-wrap items-center justify-between gap-2 shrink-0">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="font-display font-bold text-sm text-[#142344] dark:text-[#FAF3E3]">Notifications</span>
                        {unreadCount > 0 ? (
                          <span className="px-2.5 py-0.5 text-[11px] font-bold rounded-full bg-[#FFB020] text-[#142344] shrink-0">
                            {unreadCount} unread
                          </span>
                        ) : (
                          <span className="px-2.5 py-0.5 text-[11px] font-semibold rounded-full bg-[#E6D6B5] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#B8C4DC] shrink-0">
                            All caught up
                          </span>
                        )}
                      </div>

                      {unreadCount > 0 && (
                        <button
                          type="button"
                          onClick={handleMarkAllAsRead}
                          disabled={markingAll}
                          className="inline-flex items-center gap-1.5 text-xs text-[#142344] dark:text-[#FFB020] hover:bg-[#E4D3B1] dark:hover:bg-[#1B2C52] font-bold px-2.5 py-1 rounded-full transition cursor-pointer disabled:opacity-50 shrink-0"
                          title="Mark all notifications as read"
                        >
                          <CheckCheck className="w-3.5 h-3.5" />
                          <span>{markingAll ? 'Updating...' : 'Mark all read'}</span>
                        </button>
                      )}
                    </div>

                    {/* Filter Tabs */}
                    <div className="px-4 py-2.5 bg-[#F5EBDA] dark:bg-[#12203E] border-b border-[#E0CFAF] dark:border-[#243966] flex items-center gap-2 text-xs shrink-0">
                      <button
                        type="button"
                        onClick={() => setFilterMode('ALL')}
                        className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer ${
                          filterMode === 'ALL'
                            ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] shadow-xs'
                            : 'text-[#36486B] dark:text-[#B8C4DC] hover:bg-[#E7D8B9] dark:hover:bg-[#1B2C52]'
                        }`}
                      >
                        All ({notifications.length})
                      </button>
                      <button
                        type="button"
                        onClick={() => setFilterMode('UNREAD')}
                        className={`px-3 py-1 rounded-full font-semibold transition cursor-pointer flex items-center gap-1.5 ${
                          filterMode === 'UNREAD'
                            ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] shadow-xs'
                            : 'text-[#36486B] dark:text-[#B8C4DC] hover:bg-[#E7D8B9] dark:hover:bg-[#1B2C52]'
                        }`}
                      >
                        <span>Unread</span>
                        {unreadCount > 0 && (
                          <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                            filterMode === 'UNREAD' ? 'bg-[#FFB020] text-[#142344] dark:bg-[#142344] dark:text-[#FFB020]' : 'bg-[#FFB020] text-[#142344]'
                          }`}>
                            {unreadCount}
                          </span>
                        )}
                      </button>
                    </div>

                    {/* Notification List */}
                    <div className="flex-1 min-h-0 max-h-[380px] overflow-y-auto divide-y divide-[#EADBC0] dark:divide-[#243966]">
                      {displayedNotifications.length === 0 ? (
                        <div className="px-6 py-10 text-center space-y-2">
                          <Inbox className="w-10 h-10 mx-auto text-[#B5A382] dark:text-[#4F628B]" />
                          <p className="text-sm font-bold text-[#142344] dark:text-[#FAF3E3]">
                            {filterMode === 'UNREAD' ? 'No unread notifications' : 'No notifications yet'}
                          </p>
                          <p className="text-xs text-[#556585] dark:text-[#98A7C4] max-w-xs mx-auto">
                            {filterMode === 'UNREAD'
                              ? "You're all caught up! Switch to 'All' to review historical notifications."
                              : 'Real-time alerts for warranty links, claim reviews, and account updates appear here.'}
                          </p>
                        </div>
                      ) : (
                        displayedNotifications.slice(0, 15).map((n) => {
                          const meta = getNotificationMeta(n.type);
                          const isUnread = !Boolean(n.isRead === true || n.read === true);

                          return (
                            <div
                              key={n.id}
                              onClick={() => handleNotificationClick(n)}
                              className={`group px-4 py-3.5 text-xs transition cursor-pointer flex items-start gap-3 relative ${
                                isUnread
                                  ? 'bg-[#F5E7C6]/80 dark:bg-[#1B2D56] border-l-4 border-l-[#FFB020] hover:bg-[#EFE0BC] dark:hover:bg-[#223768]'
                                  : 'bg-[#FAF3E3] dark:bg-[#142344] border-l-4 border-l-transparent hover:bg-[#F3E9D2] dark:hover:bg-[#192A50]'
                              }`}
                            >
                              {/* Read/Unread Status Indicator */}
                              <div className="mt-1 shrink-0">
                                {isUnread ? (
                                  <span className="w-2.5 h-2.5 rounded-full bg-[#FFB020] ring-4 ring-[#FFB020]/25 block shadow-xs" />
                                ) : (
                                  <span className="w-2 h-2 rounded-full bg-[#CBB792] dark:bg-[#3A4F7D] block" />
                                )}
                              </div>

                              {/* Content */}
                              <div className="flex-1 min-w-0 space-y-1">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span
                                    className={`px-1.5 py-0.5 rounded text-[10px] font-semibold border ${meta.badgeBg} ${meta.badgeText} ${meta.badgeBorder}`}
                                  >
                                    {meta.category}
                                  </span>
                                  {isUnread && (
                                    <span className="px-1.5 py-0.5 rounded text-[9px] font-extrabold uppercase tracking-wider bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344]">
                                      New
                                    </span>
                                  )}
                                  <span className="text-[10px] text-[#556585] dark:text-[#98A7C4] flex items-center gap-1 ml-auto">
                                    <Clock className="w-3 h-3" />
                                    {formatNotificationTime(n.createdAt)}
                                  </span>
                                </div>

                                <p className={`leading-snug line-clamp-2 ${isUnread ? 'font-semibold text-[#142344] dark:text-[#FAF3E3]' : 'text-[#4D5F82] dark:text-[#A9B7D0]'}`}>
                                  {n.message}
                                </p>
                              </div>

                              {/* Action Buttons */}
                              <div className="flex items-center gap-1 shrink-0 self-center">
                                {isUnread && (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      markAsRead(n.id);
                                    }}
                                    title="Mark as read without opening"
                                    className="p-1 rounded-md text-[#142344] dark:text-[#FFB020] hover:bg-[#E7D5AE] dark:hover:bg-[#243B6E] transition cursor-pointer"
                                  >
                                    <CheckCircle2 className="w-4 h-4" />
                                  </button>
                                )}
                                <ChevronRight className="w-4 h-4 text-[#9E8B6B] dark:text-[#6679A3] group-hover:text-[#142344] dark:group-hover:text-[#FFB020] group-hover:translate-x-0.5 transition" />
                              </div>
                            </div>
                          );
                        })
                      )}
                    </div>

                    {/* Footer */}
                    <div className="px-4 py-2.5 bg-[#EFE2C8] dark:bg-[#16274B] border-t border-[#E0CFAF] dark:border-[#2A4172] flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
                      <span className="text-[11px] text-[#556585] dark:text-[#98A7C4]">Clicking an alert opens the record</span>
                      <Link
                        to="/notifications"
                        onClick={() => setShowNotifications(false)}
                        className="text-xs text-[#142344] dark:text-[#FFB020] hover:underline font-bold transition flex items-center gap-1"
                      >
                        <span>View All</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* User details & Profile Link */}
              <Link
                to={user.role === 'CUSTOMER' ? '/customer/profile' : user.role === 'RETAILER' ? '/retailer/profile' : '#'}
                className="flex items-center gap-2.5 text-left p-1 sm:p-1.5 rounded-2xl hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition group"
                title={user.role === 'CUSTOMER' ? 'View My Customer Profile' : 'View Profile'}
              >
                <div className="w-8 h-8 rounded-xl bg-[#142344] dark:bg-[#1B2C52] border border-[#243966] flex items-center justify-center text-[#FFB020] font-bold text-xs shrink-0 group-hover:bg-[#FFB020] group-hover:text-[#142344] transition overflow-hidden">
                  {user.profilePictureUrl && !avatarLoadError ? (
                    <img
                      src={getAccessibleImageUrl(user.profilePictureUrl)}
                      alt={user.name}
                      onError={() => setAvatarLoadError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <UserIcon className="w-4 h-4" />
                  )}
                </div>
                <div className="hidden sm:flex flex-col text-left min-w-0">
                  <span className="text-xs font-bold text-[#142344] dark:text-[#FAF3E3] group-hover:text-[#142344] dark:group-hover:text-[#FFB020] transition leading-tight truncate max-w-[120px] md:max-w-[160px] xl:max-w-[220px]">
                    {user.name}
                  </span>
                  <span className="text-[11px] text-[#556585] dark:text-[#98A7C4] leading-tight truncate max-w-[120px] md:max-w-[160px] xl:max-w-[220px]">
                    {user.email}
                  </span>
                </div>
              </Link>

              {/* Logout Button */}
              <button
                onClick={logout}
                className="p-2 text-[#556585] hover:text-rose-600 dark:text-[#98A7C4] dark:hover:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/40 rounded-xl transition cursor-pointer"
                title="Log out"
              >
                <LogOut className="w-5 h-5" />
              </button>
            </>
          ) : (
            <div className="flex items-center gap-1.5 sm:gap-3">
              <Link
                to="/login"
                className="hidden sm:inline-flex text-xs sm:text-sm font-bold text-[#142344] hover:text-[#36486B] dark:text-[#FAF3E3] dark:hover:text-[#FFB020] px-3 sm:px-4 py-2 rounded-full hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition whitespace-nowrap"
              >
                {tNav.signIn}
              </Link>
              <Link
                to="/register"
                className="text-xs sm:text-sm font-bold bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] px-3.5 sm:px-5 py-2 rounded-full shadow-xs hover:shadow-sm hover:-translate-y-0.5 transition-all whitespace-nowrap"
              >
                {tNav.getStarted}
              </Link>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Public / Auth Navigation Drawer */}
      {!isDashboardRoute && publicMenuOpen && (
        <div className="md:hidden border-t border-[#E0CFAF] dark:border-[#203460] bg-[#FAF3E3] dark:bg-[#0B1426] px-4 py-4 space-y-1.5 animate-in fade-in duration-150">
          <div className="pb-2 mb-1 border-b border-[#E5D6B8] dark:border-[#203460] flex items-center justify-between">
            <span className="text-xs font-bold text-[#556585] dark:text-[#98A7C4]">Language</span>
            <LanguageSwitcher lang={lang} onChange={setLang} variant="surface" />
          </div>
          <a
            href={isLanding ? '#capabilities' : '/#capabilities'}
            onClick={() => setPublicMenuOpen(false)}
            className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition"
          >
            {tNav.capabilities}
          </a>
          <a
            href={isLanding ? '#how-it-works' : '/#how-it-works'}
            onClick={() => setPublicMenuOpen(false)}
            className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition"
          >
            {tNav.howItWorks}
          </a>
          <a
            href={isLanding ? '#pricing' : '/#pricing'}
            onClick={() => setPublicMenuOpen(false)}
            className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition"
          >
            {tNav.pricing}
          </a>
          <a
            href={isLanding ? '#reviews' : '/#reviews'}
            onClick={() => setPublicMenuOpen(false)}
            className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition"
          >
            {tNav.reviews}
          </a>
          <Link
            to="/register/retailer"
            onClick={() => setPublicMenuOpen(false)}
            className="block px-3.5 py-2.5 rounded-xl text-sm font-semibold text-[#142344] dark:text-[#FAF3E3] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition"
          >
            {tNav.forRetailers}
          </Link>

          <div className="pt-2.5 mt-2 border-t border-[#E5D6B8] dark:border-[#203460] flex flex-col gap-2">
            {user ? (
              <Link
                to={getHomeRoute()}
                onClick={() => setPublicMenuOpen(false)}
                className="w-full px-4 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold text-sm rounded-full flex items-center justify-center gap-2 transition"
              >
                <LayoutDashboard className="w-4 h-4" />
                <span>{tNav.goToDashboard}</span>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  onClick={() => setPublicMenuOpen(false)}
                  className="w-full px-4 py-2.5 border border-[#D6C39E] dark:border-[#2A4172] text-[#142344] dark:text-[#FAF3E3] font-bold text-sm rounded-full text-center hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] transition"
                >
                  {tNav.signIn}
                </Link>
                <Link
                  to="/register"
                  onClick={() => setPublicMenuOpen(false)}
                  className="w-full px-4 py-2.5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold text-sm rounded-full text-center transition"
                >
                  {tNav.createCustomerAccount}
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
};
