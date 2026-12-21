import React from 'react';
import { Globe } from 'lucide-react';
import { CUSTOMER_LANG_OPTIONS, CustomerLang } from '../utils/customerI18n';

interface LanguageSwitcherProps {
  lang: CustomerLang;
  onChange: (lang: CustomerLang) => void;
  variant?: 'navy' | 'surface';
}

export const LanguageSwitcher: React.FC<LanguageSwitcherProps> = ({
  lang,
  onChange,
  variant = 'surface',
}) => {
  const isNavy = variant === 'navy';

  return (
    <div
      role="group"
      aria-label="Language"
      className={`inline-flex items-center gap-0.5 p-0.5 rounded-full border text-[11px] font-bold ${
        isNavy
          ? 'bg-white/10 border-white/15 text-[#FAF3E3]'
          : 'bg-[#F3E5C6] dark:bg-[#0D182E] border-[#DFCFAE] dark:border-[#243966] text-[#142344] dark:text-[#FAF3E3]'
      }`}
    >
      <Globe
        className={`w-3.5 h-3.5 ml-1.5 mr-0.5 shrink-0 ${
          isNavy ? 'text-[#FFB020]' : 'text-[#4D5F82] dark:text-[#FFB020]'
        }`}
        aria-hidden="true"
      />
      {CUSTOMER_LANG_OPTIONS.map((opt) => {
        const active = opt.code === lang;
        return (
          <button
            key={opt.code}
            type="button"
            onClick={() => onChange(opt.code)}
            aria-pressed={active}
            title={opt.nativeLabel}
            className={`px-2 py-0.5 rounded-full transition cursor-pointer ${
              active
                ? 'bg-[#FFB020] text-[#142344] font-extrabold shadow-2xs'
                : isNavy
                ? 'text-[#FAF3E3]/80 hover:text-white hover:bg-white/10'
                : 'text-[#4D5F82] dark:text-[#98A7C4] hover:text-[#142344] dark:hover:text-[#FAF3E3]'
            }`}
          >
            {opt.shortLabel}
          </button>
        );
      })}
    </div>
  );
};
