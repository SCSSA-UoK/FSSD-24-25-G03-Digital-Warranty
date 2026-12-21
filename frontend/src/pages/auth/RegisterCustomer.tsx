import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SITE_TRANSLATIONS } from '../../utils/siteI18n';
import { ShieldCheck, UserPlus, AlertCircle, CheckCircle2, Eye, EyeOff, Check } from 'lucide-react';
import { extractErrorMessage } from '../../utils/error';
import { validateSriLankaPhone, formatSriLankaPhone } from '../../utils/phoneValidation';
import { SriLankaPhoneInput } from '../../components/SriLankaPhoneInput';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';

export const RegisterCustomer: React.FC = () => {
  const { registerCustomer } = useAuth();
  const { lang } = useLanguage();
  const tAuth = SITE_TRANSLATIONS[lang].auth;
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Field-specific validation errors and touched tracking
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  const validateField = (field: string, value: string, allValues?: { password?: string }): string => {
    switch (field) {
      case 'name': {
        const trimmed = value.trim();
        if (!trimmed) return 'Full name is required.';
        if (trimmed.length < 2) return 'Full name must be at least 2 characters.';
        if (trimmed.length > 100) return 'Full name must not exceed 100 characters.';
        if (!/^[a-zA-Z\s\-'.]+$/.test(trimmed)) {
          return 'Full name can only contain letters, spaces, hyphens, and apostrophes.';
        }
        return '';
      }
      case 'email': {
        const trimmed = value.trim();
        if (!trimmed) return 'Email address is required.';
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(trimmed)) {
          return 'Please enter a valid email address (e.g. name@example.com).';
        }
        return '';
      }
      case 'phone': {
        return validateSriLankaPhone(value, { required: true, requiredMessage: 'Phone number is required.' });
      }
      case 'password': {
        if (!value) return 'Password is required.';
        if (value.length < 8) return 'Password must be at least 8 characters long.';
        if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter (A-Z).';
        if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter (a-z).';
        if (!/[0-9]/.test(value)) return 'Password must contain at least one number (0-9).';
        return '';
      }
      case 'confirmPassword': {
        if (!value) return 'Please confirm your password.';
        const pwd = allValues?.password !== undefined ? allValues.password : password;
        if (value !== pwd) return 'Passwords do not match.';
        return '';
      }
      default:
        return '';
    }
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    let val = '';
    if (field === 'name') val = name;
    if (field === 'email') val = email;
    if (field === 'phone') {
      const formatted = formatSriLankaPhone(phone);
      if (formatted !== phone) setPhone(formatted);
      val = formatted;
    }
    if (field === 'password') val = password;
    if (field === 'confirmPassword') val = confirmPassword;
    const err = validateField(field, val, { password });
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handlePasswordChange = (val: string) => {
    setPassword(val);
    if (touched.password) {
      setErrors((prev) => ({ ...prev, password: validateField('password', val) }));
    }
    if (touched.confirmPassword && confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField('confirmPassword', confirmPassword, { password: val }),
      }));
    }
  };

  const handleConfirmPasswordChange = (val: string) => {
    setConfirmPassword(val);
    if (touched.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField('confirmPassword', val, { password }),
      }));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const newErrors: { [key: string]: string } = {
      name: validateField('name', name),
      email: validateField('email', email),
      phone: validateField('phone', phone),
      password: validateField('password', password),
      confirmPassword: validateField('confirmPassword', confirmPassword, { password }),
    };

    setTouched({
      name: true,
      email: true,
      phone: true,
      password: true,
      confirmPassword: true,
    });

    const hasErrors = Object.values(newErrors).some((err) => Boolean(err));
    if (hasErrors) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      await registerCustomer({
        name: name.trim(),
        email: email.trim(),
        phone: formatSriLankaPhone(phone),
        password,
      });
      setSuccess('Registration completed successfully! Redirecting to email verification...');
      setTimeout(() => {
        navigate('/verify-email', { state: { email: email.trim() } });
      }, 1600);
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Registration failed. Please check your details.'));
      setLoading(false);
    }
  };

  return (
    <>
      <AuthGeometricBackdrop />

      <div className="relative z-10 w-full max-w-xl mx-auto bg-[#FAF3E3] dark:bg-[#101D38] p-5 sm:px-7 sm:py-5 rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.22)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] transition-colors animate-reveal">
        <div className="text-center space-y-1 mb-3.5 sm:mb-4">
          <div className="relative bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] w-11 h-11 rounded-2xl flex items-center justify-center mx-auto shadow-xs border border-[#243966]">
            <ShieldCheck className="w-5 h-5" />
            <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFB020] ring-2 ring-[#FAF3E3] dark:ring-[#142344]" />
          </div>
          <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
            {tAuth.registerCustomerTitle}
          </h2>
          <p className="text-xs sm:text-sm text-[#4D5F82] dark:text-[#B8C4DC]">
            {tAuth.registerCustomerSubtitle}
          </p>
        </div>

        {success && (
          <div className="mb-3 p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 text-emerald-800 dark:text-emerald-300 rounded-2xl text-xs sm:text-sm flex items-start gap-2.5 animate-in fade-in">
            <CheckCircle2 className="w-4 h-4 sm:w-5 sm:h-5 shrink-0 mt-0.5 text-emerald-600 dark:text-emerald-400" />
            <span className="font-medium leading-relaxed">{success}</span>
          </div>
        )}

        {error && !success && (
          <div className="mb-3 p-3 bg-red-50 dark:bg-rose-950/40 border border-red-200 dark:border-rose-800/60 text-red-700 dark:text-rose-300 rounded-2xl text-xs sm:text-sm flex items-start gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600 dark:text-rose-400" />
            <span className="break-words">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-3">
          {/* Full Name & Phone Number */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                Full Name
              </label>
              <input
                type="text"
                disabled={loading || Boolean(success)}
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  if (touched.name) {
                    setErrors((prev) => ({ ...prev, name: validateField('name', e.target.value) }));
                  }
                }}
                onBlur={() => handleBlur('name')}
                className={`w-full px-4 py-2 rounded-xl border text-sm transition ${
                  touched.name && errors.name
                    ? 'border-rose-500 dark:border-rose-500'
                    : 'border-[#D6C39E] dark:border-[#283E6B]'
                }`}
                placeholder="John Doe"
              />
              {touched.name && errors.name && (
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.name}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                Phone Number
              </label>
              <SriLankaPhoneInput
                size="sm"
                disabled={loading || Boolean(success)}
                value={phone}
                onChange={(nextPhone) => {
                  setPhone(nextPhone);
                  if (touched.phone) {
                    setErrors((prev) => ({ ...prev, phone: validateField('phone', nextPhone) }));
                  }
                }}
                onBlur={() => handleBlur('phone')}
                hasError={Boolean(touched.phone && errors.phone)}
              />
              {touched.phone && errors.phone && (
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.phone}</span>
                </p>
              )}
            </div>
          </div>

          {/* Email Address */}
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
              Email Address
            </label>
            <input
              type="email"
              disabled={loading || Boolean(success)}
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (touched.email) {
                  setErrors((prev) => ({ ...prev, email: validateField('email', e.target.value) }));
                }
              }}
              onBlur={() => handleBlur('email')}
              className={`w-full px-4 py-2 rounded-xl border text-sm transition ${
                touched.email && errors.email
                  ? 'border-rose-500 dark:border-rose-500'
                  : 'border-[#D6C39E] dark:border-[#283E6B]'
              }`}
              placeholder="john@example.com"
            />
            {touched.email && errors.email ? (
              <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{errors.email}</span>
              </p>
            ) : (
              <span className="text-[11px] text-[#556585] dark:text-[#98A7C4] mt-0.5 block">
                Used to match your purchases entered by retailers.
              </span>
            )}
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                Password
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  disabled={loading || Boolean(success)}
                  value={password}
                  onChange={(e) => handlePasswordChange(e.target.value)}
                  onBlur={() => handleBlur('password')}
                  className={`w-full pl-4 pr-10 py-2 rounded-xl border text-sm transition ${
                    touched.password && errors.password
                      ? 'border-rose-500 dark:border-rose-500'
                      : 'border-[#D6C39E] dark:border-[#283E6B]'
                  }`}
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

              {touched.password && errors.password && (
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.password}</span>
                </p>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                Confirm Password
              </label>
              <div className="relative">
                <input
                  type={showConfirmPassword ? 'text' : 'password'}
                  disabled={loading || Boolean(success)}
                  value={confirmPassword}
                  onChange={(e) => handleConfirmPasswordChange(e.target.value)}
                  onBlur={() => handleBlur('confirmPassword')}
                  className={`w-full pl-4 pr-10 py-2 rounded-xl border text-sm transition ${
                    touched.confirmPassword && errors.confirmPassword
                      ? 'border-rose-500 dark:border-rose-500'
                      : 'border-[#D6C39E] dark:border-[#283E6B]'
                  }`}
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
              {touched.confirmPassword && errors.confirmPassword ? (
                <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                  <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{errors.confirmPassword}</span>
                </p>
              ) : touched.confirmPassword && confirmPassword && confirmPassword === password ? (
                <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                  <Check className="w-3.5 h-3.5 shrink-0" />
                  <span>Passwords match</span>
                </p>
              ) : null}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || Boolean(success)}
            className="w-full py-2.5 sm:py-3 px-5 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer"
          >
            {loading ? (
              <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#142344]"></div>
            ) : success ? (
              <>
                <Check className="w-4 h-4" /> Account Created
              </>
            ) : (
              <>
                <UserPlus className="w-4 h-4" /> Create Account
              </>
            )}
          </button>
        </form>

        <div className="mt-3.5 sm:mt-4 pt-3 border-t border-[#E5D6B8] dark:border-[#243966] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1.5 text-center text-xs text-[#556585] dark:text-[#98A7C4]">
          <div>
            Already have an account?{' '}
            <Link to="/login" className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline">
              Sign In
            </Link>
          </div>
          <div>
            Want to register a business instead?{' '}
            <Link to="/register/retailer" className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline">
              Retailer Sign Up
            </Link>
          </div>
        </div>
      </div>
    </>
  );
};
