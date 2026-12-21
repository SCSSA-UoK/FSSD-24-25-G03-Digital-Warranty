import React, { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SITE_TRANSLATIONS } from '../../utils/siteI18n';
import { authApi } from '../../api';
import { ShieldCheck, LogIn, AlertCircle, Eye, EyeOff, RotateCcw, PauseCircle, CheckCircle2, ShieldAlert } from 'lucide-react';
import { extractErrorMessage } from '../../utils/error';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';

export const Login: React.FC = () => {
  const { login, setAuthSession } = useAuth();
  const { lang } = useLanguage();
  const tAuth = SITE_TRANSLATIONS[lang].auth;
  const navigate = useNavigate();
  const location = useLocation();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isInactive, setIsInactive] = useState(false);
  const [reactivating, setReactivating] = useState(false);
  const [reactivateSuccess, setReactivateSuccess] = useState<string | null>(null);

  const wasDeactivated = new URLSearchParams(location.search).get('deactivated') === 'true';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsInactive(false);
    setLoading(true);

    try {
      const user = await login({ email, password });
      const from = (location.state as any)?.from?.pathname;
      if (from) {
        navigate(from, { replace: true });
      } else if (user.role === 'ADMIN') {
        navigate('/admin', { replace: true });
      } else if (user.role === 'RETAILER') {
        navigate('/retailer', { replace: true });
      } else {
        navigate('/customer', { replace: true });
      }
    } catch (err: any) {
      const msg = extractErrorMessage(err, 'Invalid email or password.');
      if (msg.includes('ACCOUNT_INACTIVE') || msg.toLowerCase().includes('inactive')) {
        setIsInactive(true);
      }
      setError(msg);
    } finally {
      setLoading(false);
    }
  };

  const handleReactivate = async () => {
    try {
      setReactivating(true);
      setError(null);
      const res = await authApi.reactivateAccount({ email, password });
      const user = setAuthSession(res.data);
      setReactivateSuccess('Account reactivated successfully! Redirecting to your dashboard...');
      setTimeout(() => {
        if (user.role === 'ADMIN') {
          navigate('/admin', { replace: true });
        } else if (user.role === 'RETAILER') {
          navigate('/retailer', { replace: true });
        } else {
          navigate('/customer', { replace: true });
        }
      }, 900);
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Failed to reactivate account. Please verify credentials.'));
      setReactivating(false);
    }
  };

  const isSuspended = error?.toLowerCase().includes('suspended');

  return (
    <>
      <AuthGeometricBackdrop />

      <div className="relative z-10 w-full max-w-[440px] mx-auto bg-[#FAF3E3] dark:bg-[#101D38] p-6 sm:px-8 sm:py-8 rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.22)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] transition-colors animate-reveal">
        <div className="text-center space-y-2 mb-6">
          <div className="relative bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] w-12 h-12 rounded-2xl flex items-center justify-center mx-auto shadow-xs border border-[#243966]">
            <ShieldCheck className="w-6 h-6" />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFB020] ring-2 ring-[#FAF3E3] dark:ring-[#142344]" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
            {tAuth.loginTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#4D5F82] dark:text-[#B8C4DC]">
            {tAuth.loginSubtitle}
          </p>
        </div>

        {wasDeactivated && (
          <div className="mb-3 p-3 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 text-amber-900 dark:text-amber-300 rounded-2xl text-xs flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <span>
              Your account was successfully deactivated. All your warranty cards and claim records remain safely preserved. You can sign in and reactivate anytime.
            </span>
          </div>
        )}

        {reactivateSuccess && (
          <div className="mb-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-2xl text-sm flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
            <span>{reactivateSuccess}</span>
          </div>
        )}

        {error && !isInactive && (
          <div className={`mb-3 p-3 rounded-2xl text-xs flex items-start gap-2.5 ${isSuspended
            ? 'bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-800 dark:text-rose-300'
            : 'bg-red-50 dark:bg-rose-950/40 border border-red-200 dark:border-rose-800/60 text-red-700 dark:text-rose-300'
            }`}>
            {isSuspended ? (
              <ShieldAlert className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            ) : (
              <AlertCircle className="w-4 h-4 text-red-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            <span className="break-words font-medium">{error}</span>
          </div>
        )}

        {/* Inactive Account Reactivation Offer */}
        {isInactive && (
          <div className="mb-3 p-3 bg-amber-50/90 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/60 rounded-2xl space-y-2.5">
            <div className="flex items-start gap-2.5">
              <PauseCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
              <div>
                <h4 className="text-sm font-bold text-amber-950 dark:text-amber-200">Your Account is Currently Inactive</h4>
                <p className="text-xs text-amber-800 dark:text-amber-300 mt-1">
                  Your account was previously deactivated, but all your registered warranty cards and claim histories are 100% safely preserved in our system.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleReactivate}
              disabled={reactivating}
              className="w-full py-2.5 px-3 bg-[#142344] hover:bg-[#1B2F5B] text-[#FAF3E3] text-xs font-bold rounded-full shadow-xs transition flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
            >
              {reactivating ? (
                <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <RotateCcw className="w-3.5 h-3.5 text-[#FFB020]" />
              )}
              Reactivate My Account &amp; Sign In
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1.5">
              {tAuth.emailLabel}
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-sm transition"
              placeholder="you@example.com"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF]">
                {tAuth.passwordLabel}
              </label>
              <Link to="/forgot-password" className="text-xs text-[#142344] dark:text-[#FFB020] font-bold hover:underline">
                {tAuth.forgotPassword}
              </Link>
            </div>
            <div className="relative">
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full pl-4 pr-10 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-sm transition"
                placeholder="••••••••"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#556585] hover:text-[#142344] dark:text-[#98A7C4] dark:hover:text-[#FFB020] focus:outline-none transition p-0.5 cursor-pointer"
                title={showPassword ? 'Hide password' : 'Show password'}
                tabIndex={-1}
              >
                {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#142344]"></div>
            ) : (
              <>
                <LogIn className="w-4 h-4" /> {tAuth.signInButton}
              </>
            )}
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-[#E5D6B8] dark:border-[#243966] text-center space-y-2 text-xs text-[#556585] dark:text-[#98A7C4]">
          <div>
            {tAuth.noAccount}{' '}
            <Link to="/register" className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline">
              {tAuth.registerCustomerLink}
            </Link>
          </div>
          <div>
            Are you a retail merchant?{' '}
            <Link to="/register/retailer" className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline">
              Register Retailer Account
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};
