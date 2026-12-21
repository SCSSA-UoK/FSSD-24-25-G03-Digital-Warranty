import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useLanguage } from '../../context/LanguageContext';
import { SITE_TRANSLATIONS } from '../../utils/siteI18n';
import { Store, Building2, AlertCircle, CheckCircle2, Eye, EyeOff, Check } from 'lucide-react';
import { extractErrorMessage } from '../../utils/error';
import { validateSriLankaPhone, formatSriLankaPhone } from '../../utils/phoneValidation';
import { SriLankaPhoneInput } from '../../components/SriLankaPhoneInput';
import { AuthGeometricBackdrop } from '../../components/GeometricDecor';

export const RegisterRetailer: React.FC = () => {
  const { registerRetailer } = useAuth();
  const { lang } = useLanguage();
  const tAuth = SITE_TRANSLATIONS[lang].auth;
  const navigate = useNavigate();

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    businessName: '',
    registrationNumber: '',
    contactEmail: '',
    contactPhone: '',
    address: '',
    description: '',
  });

  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Field validation and touched states
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [touched, setTouched] = useState<{ [key: string]: boolean }>({});

  const validateField = (field: string, value: string, allData?: typeof formData): string => {
    const data = allData || formData;
    switch (field) {
      case 'name': {
        const trimmed = value.trim();
        if (!trimmed) return 'Representative name is required.';
        if (trimmed.length < 2) return 'Name must be at least 2 characters.';
        if (trimmed.length > 100) return 'Name must not exceed 100 characters.';
        return '';
      }
      case 'email': {
        const trimmed = value.trim();
        if (!trimmed) return 'Account email is required.';
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(trimmed)) {
          return 'Please enter a valid email address (e.g. rep@store.com).';
        }
        return '';
      }
      case 'password': {
        if (!value) return 'Account password is required.';
        if (value.length < 8) return 'Password must be at least 8 characters long.';
        if (!/[A-Z]/.test(value)) return 'Password must contain at least one uppercase letter (A-Z).';
        if (!/[a-z]/.test(value)) return 'Password must contain at least one lowercase letter (a-z).';
        if (!/[0-9]/.test(value)) return 'Password must contain at least one number (0-9).';
        return '';
      }
      case 'confirmPassword': {
        if (!value) return 'Please confirm your account password.';
        const pwd = data.password;
        if (value !== pwd) return 'Passwords do not match.';
        return '';
      }
      case 'businessName': {
        const trimmed = value.trim();
        if (!trimmed) return 'Business name is required.';
        if (trimmed.length < 2) return 'Business name must be at least 2 characters.';
        return '';
      }
      case 'registrationNumber': {
        const trimmed = value.trim();
        if (!trimmed) return 'Business registration number or tax ID is required.';
        if (trimmed.length < 3) return 'Registration number must be at least 3 characters.';
        return '';
      }
      case 'contactEmail': {
        const trimmed = value.trim();
        if (!trimmed) return 'Public contact email is required.';
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (!emailRegex.test(trimmed)) {
          return 'Please enter a valid contact email address.';
        }
        return '';
      }
      case 'contactPhone': {
        return validateSriLankaPhone(value, {
          required: true,
          requiredMessage: 'Public contact phone is required.',
        });
      }
      case 'address': {
        const trimmed = value.trim();
        if (!trimmed) return 'Store / business address is required.';
        if (trimmed.length < 5) return 'Address must be at least 5 characters.';
        return '';
      }
      default:
        return '';
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    const updated = { ...formData, [name]: value };
    setFormData(updated);

    if (touched[name]) {
      setErrors((prev) => ({ ...prev, [name]: validateField(name, value, updated) }));
    }

    if (name === 'password' && touched.confirmPassword && formData.confirmPassword) {
      setErrors((prev) => ({
        ...prev,
        confirmPassword: validateField('confirmPassword', formData.confirmPassword, updated),
      }));
    }
  };

  const handleBlur = (field: string) => {
    setTouched((prev) => ({ ...prev, [field]: true }));
    let val = (formData as any)[field] || '';
    if (field === 'contactPhone') {
      const formatted = formatSriLankaPhone(val);
      if (formatted !== val) {
        val = formatted;
        setFormData((prev) => ({ ...prev, contactPhone: formatted }));
      }
    }
    const err = validateField(field, val, formData);
    setErrors((prev) => ({ ...prev, [field]: err }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const newErrors: { [key: string]: string } = {
      name: validateField('name', formData.name),
      email: validateField('email', formData.email),
      password: validateField('password', formData.password),
      confirmPassword: validateField('confirmPassword', formData.confirmPassword),
      businessName: validateField('businessName', formData.businessName),
      registrationNumber: validateField('registrationNumber', formData.registrationNumber),
      contactEmail: validateField('contactEmail', formData.contactEmail),
      contactPhone: validateField('contactPhone', formData.contactPhone),
      address: validateField('address', formData.address),
    };

    setTouched({
      name: true,
      email: true,
      password: true,
      confirmPassword: true,
      businessName: true,
      registrationNumber: true,
      contactEmail: true,
      contactPhone: true,
      address: true,
    });

    const hasErrors = Object.values(newErrors).some((err) => Boolean(err));
    if (hasErrors) {
      setErrors(newErrors);
      return;
    }

    setLoading(true);

    try {
      const { confirmPassword: _, ...payload } = formData;
      await registerRetailer({
        ...payload,
        name: payload.name.trim(),
        email: payload.email.trim(),
        businessName: payload.businessName.trim(),
        registrationNumber: payload.registrationNumber.trim(),
        contactEmail: payload.contactEmail.trim(),
        contactPhone: formatSriLankaPhone(payload.contactPhone),
        address: payload.address.trim(),
        description: payload.description.trim() || undefined,
      });
      setSuccess('Retailer application submitted successfully! Your account registration is under review. Redirecting...');
      setTimeout(() => {
        navigate('/retailer');
      }, 1800);
    } catch (err: any) {
      setError(extractErrorMessage(err, 'Retailer registration failed. Please check the details.'));
      setLoading(false);
    }
  };

  return (
    <>
      <AuthGeometricBackdrop />

      <div className="relative z-10 w-full max-w-4xl mx-auto bg-[#FAF3E3] dark:bg-[#101D38] p-5 sm:px-7 sm:py-5 rounded-[2rem] border border-[#E0CFAF] dark:border-[#283F70] shadow-[0_24px_60px_-24px_rgba(20,35,68,0.22)] dark:shadow-[0_24px_60px_-20px_rgba(0,0,0,0.65)] transition-colors animate-reveal">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-3 mb-3.5 border-b border-[#E5D6B8] dark:border-[#243966]">
          <div className="flex items-center gap-3 min-w-0">
            <div className="relative bg-[#142344] dark:bg-[#1B2C52] text-[#FFB020] w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-xs border border-[#243966]">
              <Store className="w-5 h-5" />
              <span className="absolute -top-1 -right-1 w-3 h-3 rounded-full bg-[#FFB020] ring-2 ring-[#FAF3E3] dark:ring-[#142344]" />
            </div>
            <div className="min-w-0">
              <h2 className="font-display text-xl sm:text-2xl font-extrabold text-[#142344] dark:text-[#FAF3E3] tracking-tight">
                {tAuth.registerRetailerTitle}
              </h2>
              <p className="text-xs text-[#4D5F82] dark:text-[#B8C4DC]">
                {tAuth.registerRetailerSubtitle}
              </p>
            </div>
          </div>
          <div className="text-xs text-[#556585] dark:text-[#98A7C4] shrink-0">
            {tAuth.alreadyHaveAccount}{' '}
            <Link to="/login" className="text-[#142344] dark:text-[#FFB020] font-bold hover:underline">
              {tAuth.signInLink}
            </Link>
          </div>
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
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-6 items-start">
            {/* Left Column: Account Login Credentials */}
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase text-[#142344] dark:text-[#FFB020] tracking-[0.14em] border-b border-[#E5D6B8] dark:border-[#243966] pb-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
                <span>Account Login Credentials</span>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                  Representative Name
                </label>
                <input
                  type="text"
                  name="name"
                  disabled={loading || Boolean(success)}
                  value={formData.name}
                  onChange={handleChange}
                  onBlur={() => handleBlur('name')}
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm transition ${
                    touched.name && errors.name
                      ? 'border-rose-500 dark:border-rose-500'
                      : 'border-[#D6C39E] dark:border-[#283E6B]'
                  }`}
                  placeholder="Jane Smith"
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
                  Account Email
                </label>
                <input
                  type="email"
                  name="email"
                  disabled={loading || Boolean(success)}
                  value={formData.email}
                  onChange={handleChange}
                  onBlur={() => handleBlur('email')}
                  className={`w-full px-3.5 py-2 rounded-xl border text-sm transition ${
                    touched.email && errors.email
                      ? 'border-rose-500 dark:border-rose-500'
                      : 'border-[#D6C39E] dark:border-[#283E6B]'
                  }`}
                  placeholder="rep@store.com"
                />
                {touched.email && errors.email && (
                  <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{errors.email}</span>
                  </p>
                )}
              </div>

              {/* Password & Confirm Password */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Account Password
                  </label>
                  <div className="relative">
                    <input
                      type={showPassword ? 'text' : 'password'}
                      name="password"
                      disabled={loading || Boolean(success)}
                      value={formData.password}
                      onChange={handleChange}
                      onBlur={() => handleBlur('password')}
                      className={`w-full pl-3.5 pr-9 py-2 rounded-xl border text-sm transition ${
                        touched.password && errors.password
                          ? 'border-rose-500 dark:border-rose-500'
                          : 'border-[#D6C39E] dark:border-[#283E6B]'
                      }`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#556585] hover:text-[#142344] dark:text-[#98A7C4] dark:hover:text-[#FFB020] focus:outline-none transition p-0.5 cursor-pointer"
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
                      name="confirmPassword"
                      disabled={loading || Boolean(success)}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      onBlur={() => handleBlur('confirmPassword')}
                      className={`w-full pl-3.5 pr-9 py-2 rounded-xl border text-sm transition ${
                        touched.confirmPassword && errors.confirmPassword
                          ? 'border-rose-500 dark:border-rose-500'
                          : 'border-[#D6C39E] dark:border-[#283E6B]'
                      }`}
                      placeholder="••••••••"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#556585] hover:text-[#142344] dark:text-[#98A7C4] dark:hover:text-[#FFB020] focus:outline-none transition p-0.5 cursor-pointer"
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
                  ) : touched.confirmPassword && formData.confirmPassword && formData.confirmPassword === formData.password ? (
                    <p className="text-xs text-emerald-600 dark:text-emerald-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>Passwords match</span>
                    </p>
                  ) : null}
                </div>
              </div>
            </div>

            {/* Right Column: Business & Store Information */}
            <div className="space-y-2.5">
              <div className="text-xs font-extrabold uppercase text-[#142344] dark:text-[#FFB020] tracking-[0.14em] border-b border-[#E5D6B8] dark:border-[#243966] pb-1 flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#FFB020]" />
                <span>Business &amp; Store Information</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Business Name
                  </label>
                  <input
                    type="text"
                    name="businessName"
                    disabled={loading || Boolean(success)}
                    value={formData.businessName}
                    onChange={handleChange}
                    onBlur={() => handleBlur('businessName')}
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm transition ${
                      touched.businessName && errors.businessName
                        ? 'border-rose-500 dark:border-rose-500'
                        : 'border-[#D6C39E] dark:border-[#283E6B]'
                    }`}
                    placeholder="Apex Electronics Ltd"
                  />
                  {touched.businessName && errors.businessName && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.businessName}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Business Reg. / Tax ID
                  </label>
                  <input
                    type="text"
                    name="registrationNumber"
                    disabled={loading || Boolean(success)}
                    value={formData.registrationNumber}
                    onChange={handleChange}
                    onBlur={() => handleBlur('registrationNumber')}
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm transition ${
                      touched.registrationNumber && errors.registrationNumber
                        ? 'border-rose-500 dark:border-rose-500'
                        : 'border-[#D6C39E] dark:border-[#283E6B]'
                    }`}
                    placeholder="REG-8921734"
                  />
                  {touched.registrationNumber && errors.registrationNumber && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.registrationNumber}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Public Contact Email
                  </label>
                  <input
                    type="email"
                    name="contactEmail"
                    disabled={loading || Boolean(success)}
                    value={formData.contactEmail}
                    onChange={handleChange}
                    onBlur={() => handleBlur('contactEmail')}
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm transition ${
                      touched.contactEmail && errors.contactEmail
                        ? 'border-rose-500 dark:border-rose-500'
                        : 'border-[#D6C39E] dark:border-[#283E6B]'
                    }`}
                    placeholder="support@apex.com"
                  />
                  {touched.contactEmail && errors.contactEmail && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.contactEmail}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Public Contact Phone
                  </label>
                  <SriLankaPhoneInput
                    name="contactPhone"
                    size="sm"
                    disabled={loading || Boolean(success)}
                    value={formData.contactPhone}
                    onChange={(nextPhone) => {
                      const updated = { ...formData, contactPhone: nextPhone };
                      setFormData(updated);
                      if (touched.contactPhone) {
                        setErrors((prev) => ({
                          ...prev,
                          contactPhone: validateField('contactPhone', nextPhone, updated),
                        }));
                      }
                    }}
                    onBlur={() => handleBlur('contactPhone')}
                    hasError={Boolean(touched.contactPhone && errors.contactPhone)}
                  />
                  {touched.contactPhone && errors.contactPhone && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.contactPhone}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Store / Business Address
                  </label>
                  <input
                    type="text"
                    name="address"
                    disabled={loading || Boolean(success)}
                    value={formData.address}
                    onChange={handleChange}
                    onBlur={() => handleBlur('address')}
                    className={`w-full px-3.5 py-2 rounded-xl border text-sm transition ${
                      touched.address && errors.address
                        ? 'border-rose-500 dark:border-rose-500'
                        : 'border-[#D6C39E] dark:border-[#283E6B]'
                    }`}
                    placeholder="123 Tech Boulevard, Suite 400"
                  />
                  {touched.address && errors.address && (
                    <p className="text-xs text-rose-600 dark:text-rose-400 mt-1 flex items-center gap-1 font-medium animate-in fade-in">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{errors.address}</span>
                    </p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-[#36486B] dark:text-[#C4CEDF] mb-1">
                    Business Description (Optional)
                  </label>
                  <textarea
                    name="description"
                    rows={1}
                    disabled={loading || Boolean(success)}
                    value={formData.description}
                    onChange={handleChange}
                    className="w-full px-3.5 py-2 rounded-xl border border-[#D6C39E] dark:border-[#283E6B] text-sm resize-none"
                    placeholder="Consumer electronics and home appliances..."
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="pt-3 border-t border-[#E5D6B8] dark:border-[#243966] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex-1 bg-[#F3E5C6] dark:bg-[#1B2C52] px-3 py-2 rounded-xl border border-[#FFB020]/50 text-[11px] text-[#142344] dark:text-[#FAF3E3] leading-snug">
              <strong className="text-[#B87300] dark:text-[#FFB020]">Notice:</strong> Retailer registrations require verification and approval by the platform administrator before catalog and purchase tools become active.
            </div>

            <button
              type="submit"
              disabled={loading || Boolean(success)}
              className="w-full sm:w-auto sm:min-w-[210px] py-2.5 px-6 bg-[#FFB020] hover:bg-[#EDA012] text-[#142344] font-bold rounded-full transition-all flex items-center justify-center gap-2 shadow-sm hover:shadow-md hover:-translate-y-0.5 disabled:opacity-50 cursor-pointer shrink-0"
            >
              {loading ? (
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-[#142344]"></div>
              ) : success ? (
                <>
                  <Check className="w-4 h-4" /> Application Submitted
                </>
              ) : (
                <>
                  <Building2 className="w-4 h-4" /> Submit Application
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </>
  );
};
