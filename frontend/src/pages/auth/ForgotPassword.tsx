import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { authApi } from '../../api';
import {
  KeyRound,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Eye,
  EyeOff,
  Mail,
  Clock,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Lock,
} from 'lucide-react';
import { extractErrorMessage } from '../../utils/error';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';

type ResetStep = 'REQUEST' | 'VERIFY_OTP' | 'SET_PASSWORD' | 'SUCCESS';

export const ForgotPassword: React.FC = () => {
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [otp, setOtp] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [step, setStep] = useState<ResetStep>('REQUEST');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Timer states
  const [expiresIn, setExpiresIn] = useState<number>(300); // 5 minutes (300 seconds)
  const [resendCooldown, setResendCooldown] = useState<number>(60); // 60s cooldown

  // Expiration countdown for OTP (5 minutes)
  useEffect(() => {
    if (step !== 'VERIFY_OTP') return;
    if (expiresIn <= 0) return;

    const timer = setInterval(() => {
      setExpiresIn((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(timer);
  }, [step, expiresIn]);

  // Resend cooldown countdown (60s)
  useEffect(() => {
    if (step !== 'VERIFY_OTP') return;
    if (resendCooldown <= 0) return;

    const cooldownTimer = setInterval(() => {
      setResendCooldown((prev) => Math.max(0, prev - 1));
    }, 1000);

    return () => clearInterval(cooldownTimer);
  }, [step, resendCooldown]);

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  // Step 1: Request 6-digit OTP to Primary Email
  const handleRequestOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError('Please enter your primary account email address.');
      return;
    }

    setLoading(true);

    try {
      const res = await authApi.forgotPassword(trimmedEmail);
      setMessage(
        res.message ||
          `A 6-digit password reset verification code has been sent to your primary registered email address: ${trimmedEmail}.`
      );
      setStep('VERIFY_OTP');
      setExpiresIn(300);
      setResendCooldown(60);
      setOtp('');
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Failed to request password reset code.'));
    } finally {
      setLoading(false);
    }
  };

  // Resend OTP
  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;

    setError(null);
    setMessage(null);
    setResending(true);

    try {
      const res = await authApi.forgotPassword(email.trim());
      setMessage(
        res.message ||
          `A new 6-digit verification code has been sent to your primary registered email: ${email.trim()}.`
      );
      setExpiresIn(300);
      setResendCooldown(60);
      setOtp('');
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Failed to resend code. Please try again.'));
    } finally {
      setResending(false);
    }
  };

  // Step 2: Verify 6-digit OTP
  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    const cleanOtp = otp.trim();
    if (!/^\d{6}$/.test(cleanOtp)) {
      setError('Please enter a valid 6-digit numeric verification code.');
      return;
    }

    if (expiresIn <= 0) {
      setError('This verification code has expired. Please request a new code.');
      return;
    }

    setLoading(true);

    try {
      const res = await authApi.verifyResetOtp(email.trim(), cleanOtp);
      const token = res.data?.resetToken;
      if (!token) {
        throw new Error('Reset authorization token missing from response.');
      }
      setResetToken(token);
      setMessage('Code verified successfully! You may now set your new password.');
      setStep('SET_PASSWORD');
    } catch (err: any) {
      setError(
        extractErrorMessage(
          err,
          'Invalid or expired verification code. Please check and try again.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Reset Password (only allowed after OTP verification)
  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);

    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters long.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Passwords do not match. Please verify.');
      return;
    }

    if (!resetToken) {
      setError('Missing OTP verification session. Please verify your OTP code again.');
      setStep('VERIFY_OTP');
      return;
    }

    setLoading(true);

    try {
      await authApi.resetPassword(resetToken, newPassword);
      setStep('SUCCESS');
      setMessage('Password successfully reset! Redirecting to sign in...');
      setTimeout(() => {
        navigate('/login', {
          state: { message: 'Password reset successful. Please sign in with your new password.' },
        });
      }, 2500);
    } catch (err: any) {
      setError(
        extractErrorMessage(
          err,
          'Password reset session has expired or is invalid. Please request a new verification code.'
        )
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <AuthGeometricBackdrop />

      <div className="relative z-10 w-full max-w-[460px] mx-auto bg-[#FAF3E3] dark:bg-[#101D38] p-5 sm:px-7 sm:py-5 rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.22)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] text-center transition-colors animate-reveal">
        {/* Icon */}
        <div className="relative bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-2.5 border border-[#243966]">
          {step === 'SUCCESS' ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400" />
          ) : step === 'SET_PASSWORD' ? (
            <Lock className="w-5 h-5" />
          ) : (
            <KeyRound className="w-5 h-5" />
          )}
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFB020] ring-2 ring-[#FAF3E3] dark:ring-[#142344]" />
        </div>

        {/* Header */}
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
          {step === 'REQUEST' && 'Reset Password'}
          {step === 'VERIFY_OTP' && 'Verify Reset Code'}
          {step === 'SET_PASSWORD' && 'Create New Password'}
          {step === 'SUCCESS' && 'Password Reset Complete'}
        </h2>

        <p className="text-xs sm:text-sm text-[#4D5F82] dark:text-[#B8C4DC] mt-1 mb-3.5">
          {step === 'REQUEST' &&
            'Enter your primary registered account email address to receive a secure 6-digit verification code.'}
          {step === 'VERIFY_OTP' && (
            <span>
              Enter the 6-digit code sent to your primary email:{' '}
              <strong className="text-[#142344] dark:text-[#FAF3E3] font-bold">{email}</strong>
            </span>
          )}
          {step === 'SET_PASSWORD' &&
            'Verification confirmed. Choose a strong new password for your account.'}
          {step === 'SUCCESS' &&
            'Your password has been securely updated. You can now log in with your new password.'}
        </p>

        {/* Step Progress Pills */}
        {step !== 'SUCCESS' && (
          <div className="flex flex-wrap items-center justify-center gap-1.5 sm:gap-2 mb-4">
            <div
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-bold transition ${
                step === 'REQUEST'
                  ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] shadow-xs'
                  : 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
              }`}
            >
              <span>1</span>
              <span>Email</span>
            </div>
            <div className="w-2.5 sm:w-3 h-0.5 bg-[#D6C39E] dark:bg-[#283E6B]"></div>
            <div
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-bold transition ${
                step === 'VERIFY_OTP'
                  ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] shadow-xs'
                  : step === 'SET_PASSWORD'
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                  : 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#556585] dark:text-[#98A7C4] border border-[#D6C39E] dark:border-[#243966]'
              }`}
            >
              <span>2</span>
              <span>Verify OTP</span>
            </div>
            <div className="w-2.5 sm:w-3 h-0.5 bg-[#D6C39E] dark:bg-[#283E6B]"></div>
            <div
              className={`flex items-center gap-1.5 px-2.5 sm:px-3 py-1 rounded-full text-xs font-bold transition ${
                step === 'SET_PASSWORD'
                  ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FAF3E3] dark:text-[#142344] shadow-xs'
                  : 'bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#556585] dark:text-[#98A7C4] border border-[#D6C39E] dark:border-[#243966]'
              }`}
            >
              <span>3</span>
              <span>Password</span>
            </div>
          </div>
        )}

        {/* Success Message Banner */}
        {message && (
          <div className="mb-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-2xl text-xs sm:text-sm flex items-start gap-2.5 text-left animate-in fade-in duration-150">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
            <span className="break-words leading-relaxed">{message}</span>
          </div>
        )}

        {/* Error Message Banner */}
        {error && (
          <div className="mb-3 p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 text-rose-700 dark:text-rose-300 rounded-2xl text-xs sm:text-sm flex items-start gap-2.5 text-left animate-in fade-in duration-150">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
            <span className="break-words leading-relaxed">{error}</span>
          </div>
        )}

        {/* STEP 1: Request OTP */}
        {step === 'REQUEST' && (
          <form onSubmit={handleRequestOtp} className="space-y-3 text-left">
            <div className="p-3 bg-[#F3E5C6] dark:bg-[#1B2C52] border border-[#FFB020]/50 rounded-2xl text-xs text-[#142344] dark:text-[#FAF3E3] flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 text-[#B87300] dark:text-[#FFB020] shrink-0 mt-0.5" />
              <div className="leading-relaxed">
                <strong>Primary Email Required:</strong> Password reset verification codes are sent{' '}
                <strong>only to your primary registered account email address</strong>. Secondary,
                alternative, or purchase-linked emails cannot receive reset codes.
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                Primary Registered Email Address
              </label>
              <div className="relative">
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-sm"
                  placeholder="primary@example.com"
                  autoFocus
                />
                <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-[#556585] dark:text-[#98A7C4]" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email.trim()}
              className="w-full py-2.5 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#142344]"></div>
                  <span>Sending Verification Code...</span>
                </div>
              ) : (
                <>
                  <Mail className="w-4 h-4" /> Send 6-Digit Reset Code
                </>
              )}
            </button>
          </form>
        )}

        {/* STEP 2: Verify 6-digit OTP */}
        {step === 'VERIFY_OTP' && (
          <form onSubmit={handleVerifyOtp} className="space-y-3 text-left">
            <div className="p-3 bg-[#EFE2C8] dark:bg-[#1B2C52] border border-[#D6C39E] dark:border-[#243966] rounded-2xl text-xs flex items-center justify-between gap-2">
              <div className="min-w-0">
                <span className="text-[#556585] dark:text-[#98A7C4] block text-[11px]">Primary Email:</span>
                <span className="font-bold text-[#142344] dark:text-[#FAF3E3] truncate block">
                  {email}
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  setStep('REQUEST');
                  setError(null);
                  setMessage(null);
                }}
                className="px-3 py-1 text-xs font-bold text-[#142344] dark:text-[#FFB020] hover:bg-[#E4D3B1] dark:hover:bg-[#243B6E] rounded-full transition shrink-0 cursor-pointer"
              >
                Change Email
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                6-Digit Verification Code
              </label>
              <input
                type="text"
                required
                maxLength={6}
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                className="w-full px-3 sm:px-4 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-xl sm:text-2xl font-mono font-bold tracking-[0.2em] sm:tracking-[0.35em] text-center"
                placeholder="••••••"
                autoFocus
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1.5 text-[#556585] dark:text-[#98A7C4]">
                <Clock className="w-3.5 h-3.5" />
                <span>
                  Expires in:{' '}
                  <strong
                    className={`font-mono font-bold ${
                      expiresIn < 60
                        ? 'text-rose-600 dark:text-rose-400'
                        : 'text-[#142344] dark:text-[#FAF3E3]'
                    }`}
                  >
                    {formatTime(expiresIn)}
                  </strong>
                </span>
              </div>

              <button
                type="button"
                onClick={handleResendOtp}
                disabled={resendCooldown > 0 || resending}
                className="flex items-center gap-1 font-bold text-[#142344] dark:text-[#FFB020] hover:underline disabled:text-[#8E98AD] dark:disabled:text-[#4F628B] transition cursor-pointer disabled:cursor-not-allowed"
              >
                <RotateCcw className={`w-3.5 h-3.5 ${resending ? 'animate-spin' : ''}`} />
                <span>
                  {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : 'Resend Code'}
                </span>
              </button>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('REQUEST');
                  setError(null);
                  setMessage(null);
                }}
                className="px-4 py-2.5 border border-[#D6C39E] dark:border-[#283E6B] text-[#142344] dark:text-[#FAF3E3] rounded-full text-xs font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                type="submit"
                disabled={loading || otp.trim().length !== 6 || expiresIn <= 0}
                className="flex-1 py-2.5 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#142344]"></div>
                    <span>Verifying Code...</span>
                  </div>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4" /> Verify Code
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 3: Set New Password */}
        {step === 'SET_PASSWORD' && (
          <form onSubmit={handleResetPassword} className="space-y-3 text-left">
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 rounded-2xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
              <span>OTP verified for primary account <strong className="break-all">{email}</strong>. Please enter your new password.</span>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                New Password (Min 6 chars)
              </label>
              <div className="relative">
                <input
                  type={showNewPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full pl-4 pr-10 py-2 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-sm"
                  placeholder="••••••••"
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#556585] hover:text-[#142344] dark:text-[#98A7C4] dark:hover:text-[#FFB020] focus:outline-none transition p-0.5 cursor-pointer"
                  title={showNewPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showNewPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                Confirm New Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  className="w-full pl-4 pr-10 py-2 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-sm"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#556585] hover:text-[#142344] dark:text-[#98A7C4] dark:hover:text-[#FFB020] focus:outline-none transition p-0.5 cursor-pointer"
                  title={showConfirmPassword ? 'Hide password' : 'Show password'}
                  tabIndex={-1}
                >
                  {showConfirmPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row gap-2.5 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('VERIFY_OTP');
                  setError(null);
                  setMessage(null);
                }}
                className="px-4 py-2.5 border border-[#D6C39E] dark:border-[#283E6B] text-[#142344] dark:text-[#FAF3E3] rounded-full text-xs font-bold hover:bg-[#EFE2C8] dark:hover:bg-[#1B2C52] transition flex items-center justify-center gap-1 cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" /> Back
              </button>
              <button
                type="submit"
                disabled={loading || !newPassword || newPassword.length < 6 || !confirmPassword}
                className="flex-1 py-2.5 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <div className="flex items-center gap-2">
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-[#142344]"></div>
                    <span>Updating Password...</span>
                  </div>
                ) : (
                  <>
                    <Lock className="w-4 h-4" /> Reset Password
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* STEP 4: Success */}
        {step === 'SUCCESS' && (
          <div className="space-y-3.5 pt-1">
            <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
              You will be redirected to the sign-in page shortly.
            </p>
            <Link
              to="/login"
              className="w-full py-2.5 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition flex items-center justify-center gap-2 shadow-xs cursor-pointer text-sm"
            >
              Sign In With New Password
            </Link>
          </div>
        )}

        {/* Footer Link */}
        <div className="mt-4 pt-3.5 border-t border-[#E5D6B8] dark:border-[#243966] text-xs text-[#556585] dark:text-[#98A7C4]">
          <Link
            to="/login"
            className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline inline-flex items-center gap-1"
          >
            <ArrowLeft className="w-3 h-3" /> Return to Sign In
          </Link>
        </div>
      </div>
    </>
  );
};
