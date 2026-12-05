import React, { useMemo, useState } from 'react';
import { authApi } from '../api';
import { KeyRound, Lock, Eye, EyeOff, CheckCircle2, AlertCircle, Check } from 'lucide-react';

interface PasswordStrength {
  score: number;
  label: string;
  barClass: string;
  textClass: string;
}

const evaluateStrength = (password: string): PasswordStrength => {
  if (!password) {
    return { score: 0, label: '', barClass: '', textClass: '' };
  }
  let score = 0;
  if (password.length >= 6) score += 1;
  if (password.length >= 10) score += 1;
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score += 1;
  if (/\d/.test(password) && /[^A-Za-z0-9]/.test(password)) score += 1;
  else if (/\d/.test(password) && score < 3) score += 1;

  const clamped = Math.min(4, Math.max(1, score));
  if (clamped === 1) {
    return {
      score: 1,
      label: 'Weak',
      barClass: 'bg-rose-500',
      textClass: 'text-rose-600 dark:text-rose-400',
    };
  }
  if (clamped === 2) {
    return {
      score: 2,
      label: 'Fair',
      barClass: 'bg-amber-500',
      textClass: 'text-amber-700 dark:text-amber-400',
    };
  }
  if (clamped === 3) {
    return {
      score: 3,
      label: 'Good',
      barClass: 'bg-sky-500',
      textClass: 'text-sky-700 dark:text-sky-400',
    };
  }
  return {
    score: 4,
    label: 'Strong',
    barClass: 'bg-emerald-500',
    textClass: 'text-emerald-700 dark:text-emerald-400',
  };
};

export const PasswordSecurityCard: React.FC = () => {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const strength = useMemo(() => evaluateStrength(newPassword), [newPassword]);
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);

    if (!currentPassword) {
      setError('Enter your current password to continue.');
      return;
    }
    if (newPassword.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    if (newPassword === currentPassword) {
      setError('Choose a new password that differs from your current one.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setError('New password and confirmation do not match.');
      return;
    }

    try {
      setSaving(true);
      await authApi.changePassword({ currentPassword, newPassword });
      setSuccess('Password updated.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => setSuccess(null), 4000);
    } catch (err: any) {
      setError(err.response?.data?.message || 'Could not update password. Check your current password and try again.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="h-full bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 flex flex-col gap-5">
      <div className="flex items-center gap-3 pb-3.5 border-b border-[#E5D6B8] dark:border-[#243966]">
        <div className="p-2.5 rounded-xl bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#DFCFAE] dark:border-[#2C4375]">
          <KeyRound className="w-5 h-5" />
        </div>
        <div>
          <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">
            Password &amp; Sign-in Security
          </h3>
          <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
            Update your login password regularly to keep your account protected
          </p>
        </div>
      </div>

      {success && (
        <div role="status" className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      {error && (
        <div role="alert" className="p-3 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 rounded-xl text-xs text-rose-800 dark:text-rose-300 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex-1 flex flex-col gap-4">
        <div>
          <label htmlFor="sec-current-password" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
            Current password
          </label>
          <div className="relative">
            <input
              id="sec-current-password"
              type={showCurrent ? 'text' : 'password'}
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              required
              autoComplete="current-password"
              className="w-full pl-9 pr-10 py-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-xl text-sm"
              placeholder="Enter current password"
            />
            <Lock className="w-4 h-4 text-[#7E8AA4] absolute left-3 top-3 pointer-events-none" />
            <button
              type="button"
              onClick={() => setShowCurrent((prev) => !prev)}
              className="absolute right-3 top-2.5 text-[#7E8AA4] hover:text-[#142344] dark:hover:text-[#FAF3E3] p-0.5 cursor-pointer"
              aria-label={showCurrent ? 'Hide current password' : 'Show current password'}
            >
              {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="sec-new-password" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
            New password
          </label>
          <div className="relative">
            <input
              id="sec-new-password"
              type={showNew ? 'text' : 'password'}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full pl-9 pr-10 py-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-xl text-sm"
              placeholder="At least 6 characters"
            />
            <KeyRound className="w-4 h-4 text-[#7E8AA4] absolute left-3 top-3 pointer-events-none" />
            <button
              type="button"
              onClick={() => setShowNew((prev) => !prev)}
              className="absolute right-3 top-2.5 text-[#7E8AA4] hover:text-[#142344] dark:hover:text-[#FAF3E3] p-0.5 cursor-pointer"
              aria-label={showNew ? 'Hide new password' : 'Show new password'}
            >
              {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>

          {newPassword.length > 0 && (
            <div className="mt-2 space-y-1.5">
              <div className="flex items-center gap-1.5">
                {[1, 2, 3, 4].map((step) => (
                  <div
                    key={step}
                    className={`h-1.5 flex-1 rounded-full transition-colors ${
                      step <= strength.score ? strength.barClass : 'bg-[#E5D6B8] dark:bg-[#243966]'
                    }`}
                  />
                ))}
                <span className={`text-[11px] font-bold ml-1 ${strength.textClass}`}>
                  {strength.label}
                </span>
              </div>
              <p className="text-[11px] text-[#556585] dark:text-[#98A7C4]">
                Use 10+ characters with uppercase, lowercase, numbers, and symbols for strongest protection.
              </p>
            </div>
          )}
        </div>

        <div>
          <label htmlFor="sec-confirm-password" className="block text-xs font-semibold text-[#25365B] dark:text-[#D2DCEB] mb-1.5">
            Confirm new password
          </label>
          <div className="relative">
            <input
              id="sec-confirm-password"
              type={showConfirm ? 'text' : 'password'}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full pl-9 pr-10 py-2.5 border border-[#D6C39E] dark:border-[#2E467A] rounded-xl text-sm"
              placeholder="Re-enter new password"
            />
            <KeyRound className="w-4 h-4 text-[#7E8AA4] absolute left-3 top-3 pointer-events-none" />
            <button
              type="button"
              onClick={() => setShowConfirm((prev) => !prev)}
              className="absolute right-3 top-2.5 text-[#7E8AA4] hover:text-[#142344] dark:hover:text-[#FAF3E3] p-0.5 cursor-pointer"
              aria-label={showConfirm ? 'Hide confirmation password' : 'Show confirmation password'}
            >
              {showConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {confirmPassword.length > 0 && (
            <p className={`text-[11px] mt-1 flex items-center gap-1 font-medium ${
              passwordsMatch ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-600 dark:text-rose-400'
            }`}>
              {passwordsMatch ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  <span>Passwords match</span>
                </>
              ) : (
                <span>Passwords do not match yet</span>
              )}
            </p>
          )}
        </div>

        <div className="mt-auto pt-2">
          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 px-4 bg-[#142344] hover:bg-[#1E3361] dark:bg-[#FFB020] dark:hover:bg-[#EDA012] text-[#FAF3E3] dark:text-[#0B152B] rounded-xl text-xs font-bold shadow-xs transition flex items-center justify-center gap-2 disabled:opacity-50 cursor-pointer"
          >
            {saving ? (
              <>
                <span className="w-3.5 h-3.5 border-2 border-current border-t-transparent rounded-full animate-spin" />
                <span>Updating password...</span>
              </>
            ) : (
              <>
                <Lock className="w-4 h-4" />
                <span>Update password</span>
              </>
            )}
          </button>
        </div>
      </form>
    </section>
  );
};
