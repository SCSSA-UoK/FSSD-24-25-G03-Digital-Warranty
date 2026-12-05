import React from 'react';
import {
  extractSriLankaNationalDigits,
  formatFromNationalDigits,
  SRI_LANKA_PHONE_MAX_LENGTH,
  SRI_LANKA_PHONE_PLACEHOLDER,
} from '../utils/phoneValidation';

interface SriLankaPhoneInputProps {
  id?: string;
  name?: string;
  value: string;
  onChange: (formattedValue: string) => void;
  onBlur?: () => void;
  disabled?: boolean;
  required?: boolean;
  hasError?: boolean;
  size?: 'sm' | 'md';
  variant?: 'warm' | 'slate';
}

/**
 * Unified Sri Lankan phone number input displaying the fixed `LK +94` country prefix
 * alongside a rounded 9-digit `7XXXXXXXX` input box, automatically normalizing saved values
 * to `+94 XX XXX XXXX` while preventing extra digits.
 */
export const SriLankaPhoneInput: React.FC<SriLankaPhoneInputProps> = ({
  id,
  name,
  value,
  onChange,
  onBlur,
  disabled = false,
  required = false,
  hasError = false,
  size = 'md',
  variant = 'warm',
}) => {
  const displayDigits = extractSriLankaNationalDigits(value);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const nextDigits = extractSriLankaNationalDigits(e.target.value);
    onChange(formatFromNationalDigits(nextDigits));
  };

  const outerBorderClass = hasError
    ? 'border-rose-500 dark:border-rose-500'
    : variant === 'slate'
    ? 'border-slate-300 dark:border-slate-700 focus-within:border-indigo-500'
    : 'border-[#D6C39E] dark:border-[#2E467A] focus-within:border-[#142344] dark:focus-within:border-[#FFB020]';

  const outerBgClass =
    variant === 'slate'
      ? 'bg-slate-50/70 dark:bg-slate-900/90'
      : 'bg-[#F7EFE0]/70 dark:bg-[#0D182E]/80';

  const prefixTextClass =
    variant === 'slate'
      ? 'text-slate-700 dark:text-slate-200'
      : 'text-[#142344] dark:text-[#FAF3E3]';

  const innerBorderClass = hasError
    ? 'border-rose-500 dark:border-rose-500 focus:ring-rose-500/30'
    : variant === 'slate'
    ? 'border-slate-200 dark:border-slate-700 focus:ring-indigo-500'
    : 'border-[#D6C39E]/80 dark:border-[#283E6B] focus:ring-[#142344]/30 dark:focus:ring-[#FFB020]/50';

  const innerSurfaceClass =
    variant === 'slate'
      ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500'
      : 'bg-[#FAF3E3] dark:bg-[#142344] text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#7E8AA4] dark:placeholder:text-[#7E8AA4]';

  const isSmall = size === 'sm';

  return (
    <div
      className={`flex items-center gap-2 border transition ${
        isSmall ? 'rounded-xl p-1 pl-2.5' : 'rounded-2xl p-1 pl-3.5'
      } ${outerBorderClass} ${outerBgClass} ${disabled ? 'opacity-60 cursor-not-allowed' : ''}`}
    >
      {/* Fixed Country Prefix Badge: LK +94 */}
      <div
        className={`flex items-center gap-1.5 shrink-0 select-none font-semibold tracking-tight ${prefixTextClass} ${
          isSmall ? 'text-xs' : 'text-sm'
        }`}
        aria-hidden="true"
      >
        <span className="text-[10px] font-bold uppercase tracking-wider opacity-80">LK</span>
        <span className="font-mono font-bold">+94</span>
      </div>

      {/* 9-digit local subscriber pill input */}
      <input
        id={id}
        name={name}
        type="tel"
        inputMode="numeric"
        maxLength={SRI_LANKA_PHONE_MAX_LENGTH}
        disabled={disabled}
        required={required}
        value={displayDigits}
        onChange={handleInputChange}
        onBlur={onBlur}
        placeholder={SRI_LANKA_PHONE_PLACEHOLDER}
        aria-label="Sri Lanka phone number (9 digits after +94)"
        className={`w-full border font-mono tracking-wide focus:outline-none focus:ring-2 transition ${
          isSmall ? 'px-3 py-1 rounded-full text-xs' : 'px-4 py-1.5 rounded-full text-sm'
        } ${innerBorderClass} ${innerSurfaceClass}`}
      />
    </div>
  );
};
