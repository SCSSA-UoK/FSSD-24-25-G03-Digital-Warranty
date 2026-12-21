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
 * Unified single-border Sri Lankan phone number input displaying `+94 | 7XXXXXXXX`,
 * automatically normalizing saved values to `+94 XX XXX XXXX` while preventing extra digits.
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

  const containerBorderClass = hasError
    ? 'border-rose-500 dark:border-rose-500 focus-within:ring-2 focus-within:ring-rose-500/30'
    : variant === 'slate'
    ? 'border-slate-300 dark:border-slate-700 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-500/30'
    : 'border-[#D6C39E] dark:border-[#2E467A] focus-within:border-[#142344] dark:focus-within:border-[#FFB020] focus-within:ring-2 focus-within:ring-[#FFB020]/40';

  const containerSurfaceClass =
    variant === 'slate'
      ? 'bg-white dark:bg-slate-800'
      : 'bg-[#FAF3E3] dark:bg-[#091121]';

  const prefixTextClass =
    variant === 'slate'
      ? 'text-slate-600 dark:text-slate-300'
      : 'text-[#4D5F82] dark:text-[#C4CEDF]';

  const dividerClass =
    variant === 'slate'
      ? 'bg-slate-300 dark:bg-slate-600'
      : 'bg-[#D6C39E] dark:bg-[#2E467A]';

  const inputTextClass =
    variant === 'slate'
      ? 'text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500'
      : 'text-[#142344] dark:text-[#FAF3E3] placeholder:text-[#7E8AA4] dark:placeholder:text-[#7E8AA4]';

  const isSmall = size === 'sm';

  return (
    <div
      className={`flex items-center overflow-hidden border transition ${
        isSmall ? 'rounded-xl h-9' : 'rounded-xl h-11'
      } ${containerBorderClass} ${containerSurfaceClass} ${
        disabled ? 'opacity-60 cursor-not-allowed' : ''
      }`}
    >
      {/* Fixed Country Code Prefix: +94 */}
      <span
        className={`shrink-0 select-none font-mono font-bold tracking-tight ${prefixTextClass} ${
          isSmall ? 'pl-3 pr-2.5 text-xs' : 'pl-3.5 pr-3 text-sm'
        }`}
        aria-hidden="true"
      >
        +94
      </span>

      {/* Clean Vertical Divider */}
      <span
        className={`shrink-0 w-px ${isSmall ? 'h-4' : 'h-5'} ${dividerClass}`}
        aria-hidden="true"
      />

      {/* Seamless 9-digit local subscriber input */}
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
        className={`srilanka-phone-bare-input min-w-0 flex-1 h-full bg-transparent border-0 font-mono tracking-wide focus:outline-none ${
          isSmall ? 'px-2.5 text-xs' : 'px-3 text-sm'
        } ${inputTextClass}`}
      />
    </div>
  );
};
