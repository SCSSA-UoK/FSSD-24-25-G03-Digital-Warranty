import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { authApi } from '../../api';
import { CheckCircle2, Mail, AlertCircle, RefreshCw } from 'lucide-react';
import { extractErrorMessage } from '../../utils/error';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';

export const VerifyEmail: React.FC = () => {
  const { user } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const emailFromState = (location.state as any)?.email;
  const email = emailFromState || user?.email || '';

  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setMessage(null);
    setLoading(true);

    try {
      await authApi.verifyEmail(email, otp);
      setMessage('Email verified successfully! Redirecting...');
      setTimeout(() => {
        navigate('/login', { state: { email, message: 'Email verified successfully. Please sign in.' } });
      }, 1500);
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Invalid or expired OTP. Please try again.'));
    } finally {
      setLoading(false);
    }
  };

  const handleResend = async () => {
    if (!email) return;
    setError(null);
    setResending(true);
    try {
      const res: any = await authApi.resendOtp(email);
      setMessage(res?.data?.message || 'A fresh verification OTP has been sent to your email.');
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Could not resend OTP. Please wait before retrying.'));
    } finally {
      setResending(false);
    }
  };

  return (
    <>
      <AuthGeometricBackdrop />

      <div className="relative z-10 w-full max-w-[440px] mx-auto bg-[#FAF3E3] dark:bg-[#101D38] p-5 sm:px-7 sm:py-6 rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.22)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] text-center transition-colors animate-reveal">
        <div className="relative bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] w-11 h-11 rounded-2xl flex items-center justify-center mx-auto mb-3 border border-[#243966]">
          <Mail className="w-5 h-5" />
          <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFB020] ring-2 ring-[#FAF3E3] dark:ring-[#142344]" />
        </div>
        <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
          Verify Your Email
        </h2>
        <p className="text-xs sm:text-sm text-[#4D5F82] dark:text-[#B8C4DC] mt-1 mb-4">
          Enter the 6-digit verification code sent to <br />
          <span className="font-bold text-[#142344] dark:text-[#FAF3E3] break-all">{email || 'your email'}</span>
        </p>

        {message && (
          <div className="mb-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-700 dark:text-emerald-300 rounded-2xl text-xs sm:text-sm flex items-center gap-2 text-left">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            <span>{message}</span>
          </div>
        )}

        {error && (
          <div className="mb-3 p-3 bg-red-50 dark:bg-rose-950/40 border border-red-200 dark:border-rose-800/60 text-red-700 dark:text-rose-300 rounded-2xl text-xs sm:text-sm flex items-start gap-2 text-left">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600 dark:text-rose-400 mt-0.5" />
            <span className="break-words">{error}</span>
          </div>
        )}

        <form onSubmit={handleVerify} className="space-y-3.5">
          <div>
            <input
              type="text"
              required
              maxLength={6}
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, ''))}
              className="w-full text-center text-2xl sm:text-3xl font-mono font-bold tracking-[0.25em] sm:tracking-widest px-3 sm:px-4 py-2.5 rounded-xl border border-[#D6C39E] dark:border-[#283E6B]"
              placeholder="000000"
            />
            <span className="text-[11px] text-[#556585] dark:text-[#98A7C4] mt-1 block">
              Codes are time-limited (5 minutes) and single-use.
            </span>
          </div>

          <button
            type="submit"
            disabled={loading || otp.length !== 6}
            className="w-full py-2.5 sm:py-3 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#142344]"></div>
            ) : (
              'Verify Email'
            )}
          </button>
        </form>

        <div className="mt-4 pt-4 border-t border-[#E5D6B8] dark:border-[#243966] flex flex-wrap items-center justify-center gap-1.5 text-xs text-[#556585] dark:text-[#98A7C4]">
          <span>Didn&apos;t receive the code?</span>
          <button
            onClick={handleResend}
            disabled={resending}
            className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline flex items-center gap-1 cursor-pointer"
          >
            {resending && <RefreshCw className="w-3 h-3 animate-spin" />} Resend OTP
          </button>
        </div>
      </div>
    </>
  );
};
