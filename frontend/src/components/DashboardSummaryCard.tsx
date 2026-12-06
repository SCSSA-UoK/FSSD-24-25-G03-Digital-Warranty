import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Info, LucideIcon } from 'lucide-react';

export type SummaryCardAccent = 'navy' | 'steel' | 'amber' | 'ochre';

export type SummaryCardIllustration =
  | 'products'
  | 'purchases'
  | 'warranty'
  | 'claims'
  | 'retailers'
  | 'customers';

export interface DashboardSummaryCardProps {
  title: string;
  description: string;
  value: number | string;
  footerText: string;
  footerBadge?: number | string;
  icon: LucideIcon;
  illustration: SummaryCardIllustration;
  accent?: SummaryCardAccent;
  to?: string;
  className?: string;
}

const ACCENT_STYLES: Record<
  SummaryCardAccent,
  {
    cornerWash: string;
    bottomGlow: string;
    badge: string;
  }
> = {
  navy: {
    cornerWash: 'bg-[#142344]/[0.06] dark:bg-[#7DA0E8]/[0.12]',
    bottomGlow: 'bg-[#1F3566]/[0.08] dark:bg-[#2A4680]/[0.20]',
    badge: 'bg-[#142344]/12 text-[#142344] dark:bg-[#FFB020]/20 dark:text-[#FFB020]',
  },
  steel: {
    cornerWash: 'bg-[#2B487D]/[0.09] dark:bg-[#8BA7D0]/[0.12]',
    bottomGlow: 'bg-[#334E88]/[0.10] dark:bg-[#334E88]/[0.22]',
    badge: 'bg-[#1F3566]/12 text-[#1F3566] dark:bg-[#8BA7D0]/20 dark:text-[#D6E4FF]',
  },
  amber: {
    cornerWash: 'bg-[#FFB020]/[0.14] dark:bg-[#FFB020]/[0.14]',
    bottomGlow: 'bg-[#FFB020]/[0.15] dark:bg-[#FFB020]/[0.16]',
    badge: 'bg-[#FFB020]/30 text-[#8F5800] dark:bg-[#FFB020]/20 dark:text-[#FFB020]',
  },
  ochre: {
    cornerWash: 'bg-[#D6B985]/[0.22] dark:bg-[#FFB020]/[0.10]',
    bottomGlow: 'bg-[#C67D1A]/[0.12] dark:bg-[#243B6E]/[0.24]',
    badge: 'bg-[#FFB020]/25 text-[#8F5800] dark:bg-[#FFB020]/20 dark:text-[#FFB020]',
  },
};

const SummaryCardIllustrationGraphic: React.FC<{ variant: SummaryCardIllustration }> = ({
  variant,
}) => {
  switch (variant) {
    case 'products':
      return (
        <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
          <ellipse cx="64" cy="84" rx="38" ry="8" className="fill-[#142344]/[0.08] dark:fill-[#7DA0E8]/[0.14]" />
          {/* Large base isometric box */}
          <polygon points="36,52 64,39 92,52 64,65" className="fill-[#E7D5AE] dark:fill-[#2B4375]" />
          <polygon points="36,52 64,65 64,84 36,71" className="fill-[#D6C39E] dark:fill-[#1F3566]" />
          <polygon points="64,65 92,52 92,71 64,84" className="fill-[#CBB792] dark:fill-[#16274B]" />
          {/* Small top isometric box */}
          <polygon points="50,24 68,16 86,24 68,32" className="fill-[#FFB020]" fillOpacity="0.88" />
          <polygon points="50,24 68,32 68,46 50,38" className="fill-[#E09308]" fillOpacity="0.9" />
          <polygon points="68,32 86,24 86,38 68,46" className="fill-[#B87300]" fillOpacity="0.88" />
        </svg>
      );

    case 'purchases':
      return (
        <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
          <ellipse cx="64" cy="84" rx="34" ry="7" className="fill-[#142344]/[0.08] dark:fill-[#7DA0E8]/[0.14]" />
          {/* Back handle */}
          <path
            d="M48 31 C48 18, 72 18, 72 31"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="stroke-[#142344]/35 dark:stroke-[#8BA7D0]/50"
          />
          {/* Shopping tote body */}
          <path
            d="M36 32 L84 32 L90 79 C90 81.5 88 83 85.5 83 L34.5 83 C32 83 30 81.5 30 79 Z"
            className="fill-[#D8E2F0] dark:fill-[#243B6E]"
          />
          {/* Side fold shading */}
          <path
            d="M74 32 L84 32 L90 79 C90 81.5 88 83 85.5 83 L76 83 Z"
            className="fill-[#B4C6E0] dark:fill-[#1A2D58]"
          />
          {/* Front handle */}
          <path
            d="M45 34 C45 20, 69 20, 69 34"
            fill="none"
            strokeWidth="3.5"
            strokeLinecap="round"
            className="stroke-[#142344]/55 dark:stroke-[#B3CCFF]/65"
          />
          {/* Receipt tag */}
          <rect x="44" y="47" width="22" height="5" rx="2.5" className="fill-[#142344]/25 dark:fill-[#B3CCFF]/35" />
          <circle cx="48" cy="36" r="2" className="fill-[#142344]/40 dark:fill-[#FFB020]/70" />
          <circle cx="66" cy="36" r="2" className="fill-[#142344]/40 dark:fill-[#FFB020]/70" />
        </svg>
      );

    case 'warranty':
      return (
        <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
          <ellipse cx="62" cy="84" rx="36" ry="7" className="fill-[#FFB020]/[0.18] dark:fill-[#FFB020]/[0.12]" />
          <g transform="rotate(-7 62 50)">
            {/* Certificate card */}
            <rect
              x="32"
              y="18"
              width="56"
              height="62"
              rx="10"
              strokeWidth="2"
              className="fill-[#FAF3E3] dark:fill-[#1A2B50] stroke-[#DFC896] dark:stroke-[#334E88]"
            />
            {/* Header & lines */}
            <rect x="42" y="30" width="26" height="4" rx="2" className="fill-[#D6C39E] dark:fill-[#4D669B]" />
            <rect x="42" y="39" width="36" height="3.5" rx="1.75" className="fill-[#E0CFAF] dark:fill-[#395285]" />
            <rect x="42" y="47" width="30" height="3.5" rx="1.75" className="fill-[#E0CFAF] dark:fill-[#395285]" />
            <rect x="42" y="55" width="20" height="3.5" rx="1.75" className="fill-[#E0CFAF] dark:fill-[#395285]" />
          </g>
          {/* Ribbon & Gold Seal */}
          <polygon points="73,68 78,86 83,81 88,86 89,68" className="fill-[#E09308]" />
          <circle cx="81" cy="64" r="12" className="fill-[#FFB020]" />
          <circle cx="81" cy="64" r="8.5" className="fill-[#FFC04D]" />
          <path
            d="M77 64 L80 67 L86 61"
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-[#142344]"
          />
        </svg>
      );

    case 'claims':
      return (
        <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
          <ellipse cx="62" cy="85" rx="35" ry="6.5" className="fill-[#142344]/[0.09] dark:fill-[#7DA0E8]/[0.14]" />
          <g transform="rotate(-7 60 50)">
            {/* Clipboard backing */}
            <rect
              x="34"
              y="18"
              width="52"
              height="62"
              rx="9"
              strokeWidth="2"
              className="fill-[#E7D5AE] dark:fill-[#1F3566] stroke-[#CBB792] dark:stroke-[#334E88]"
            />
            {/* Inner sheet */}
            <rect x="39" y="25" width="42" height="50" rx="5" className="fill-[#FAF3E3] dark:fill-[#16274B]" />
            {/* Top clip */}
            <rect x="49" y="13" width="22" height="10" rx="4" className="fill-[#142344] dark:fill-[#4D669B]" />
            {/* Checklist rows */}
            <rect x="45" y="34" width="6" height="6" rx="1.5" className="fill-[#FFB020]/80 dark:fill-[#FFB020]/75" />
            <rect x="54" y="35.5" width="21" height="3" rx="1.5" className="fill-[#CBB792] dark:fill-[#4D669B]" />
            <rect x="45" y="45" width="6" height="6" rx="1.5" className="fill-[#FFB020]/80 dark:fill-[#FFB020]/75" />
            <rect x="54" y="46.5" width="18" height="3" rx="1.5" className="fill-[#CBB792] dark:fill-[#4D669B]" />
            <rect x="45" y="56" width="6" height="6" rx="1.5" className="fill-[#1F3566]/70 dark:fill-[#7DA0E8]/70" />
            <rect x="54" y="57.5" width="14" height="3" rx="1.5" className="fill-[#CBB792] dark:fill-[#4D669B]" />
          </g>
          {/* Alert badge */}
          <circle cx="84" cy="67" r="12" className="fill-[#142344] dark:fill-[#FFB020]" />
          <rect x="82.7" y="60.5" width="2.6" height="8" rx="1.3" className="fill-[#FFB020] dark:fill-[#0B152B]" />
          <circle cx="84" cy="72" r="1.5" className="fill-[#FFB020] dark:fill-[#0B152B]" />
        </svg>
      );

    case 'retailers':
      return (
        <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
          <ellipse cx="62" cy="84" rx="37" ry="6.5" className="fill-[#142344]/[0.08] dark:fill-[#7DA0E8]/[0.14]" />
          {/* Secondary commercial wing */}
          <rect
            x="64"
            y="34"
            width="28"
            height="46"
            rx="4"
            className="fill-[#E7D5AE] dark:fill-[#243B6E]"
          />
          <rect x="70" y="41" width="6" height="7" rx="1.5" className="fill-[#142344]/35 dark:fill-[#8BA7D0]/35" />
          <rect x="80" y="41" width="6" height="7" rx="1.5" className="fill-[#142344]/35 dark:fill-[#8BA7D0]/35" />
          <rect x="70" y="53" width="6" height="7" rx="1.5" className="fill-[#142344]/35 dark:fill-[#8BA7D0]/35" />
          <rect x="80" y="53" width="6" height="7" rx="1.5" className="fill-[#142344]/35 dark:fill-[#8BA7D0]/35" />
          {/* Primary corporate building */}
          <rect
            x="30"
            y="20"
            width="40"
            height="60"
            rx="5"
            className="fill-[#142344] dark:fill-[#1A2B50]"
          />
          <rect x="36" y="16" width="28" height="5" rx="2" className="fill-[#2B487D] dark:fill-[#334E88]" />
          {/* Corporate window grid */}
          <rect x="37" y="28" width="9" height="8" rx="1.8" className="fill-[#FAF3E3]/85 dark:fill-[#8BA7D0]/45" />
          <rect x="52" y="28" width="9" height="8" rx="1.8" className="fill-[#FAF3E3]/85 dark:fill-[#8BA7D0]/45" />
          <rect x="37" y="41" width="9" height="8" rx="1.8" className="fill-[#FAF3E3]/85 dark:fill-[#8BA7D0]/45" />
          <rect x="52" y="41" width="9" height="8" rx="1.8" className="fill-[#FFB020]/90" />
          <rect x="37" y="54" width="9" height="8" rx="1.8" className="fill-[#FAF3E3]/85 dark:fill-[#8BA7D0]/45" />
          <rect x="52" y="54" width="9" height="8" rx="1.8" className="fill-[#FAF3E3]/85 dark:fill-[#8BA7D0]/45" />
          {/* Entrance portal */}
          <rect x="44" y="67" width="12" height="13" rx="2" className="fill-[#F3E5C6] dark:fill-[#0B152B]" />
          {/* Verified partner emblem */}
          <circle cx="84" cy="68" r="10.5" className="fill-[#FFB020]" />
          <path
            d="M79.5 68 L82.8 71.2 L88.8 65"
            fill="none"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-[#142344]"
          />
        </svg>
      );

    case 'customers':
      return (
        <svg viewBox="0 0 112 96" className="w-full h-full" aria-hidden="true">
          <ellipse cx="64" cy="84" rx="35" ry="7" className="fill-[#142344]/[0.08] dark:fill-[#7DA0E8]/[0.14]" />
          {/* Back profile card */}
          <rect
            x="46"
            y="22"
            width="44"
            height="54"
            rx="10"
            className="fill-[#EFE2C8] dark:fill-[#1F3566]"
          />
          {/* Front profile card */}
          <rect
            x="32"
            y="30"
            width="48"
            height="50"
            rx="10"
            strokeWidth="2"
            className="fill-[#FAF3E3] dark:fill-[#1A2B50] stroke-[#D6C39E] dark:stroke-[#334E88]"
          />
          {/* Avatar */}
          <circle cx="56" cy="48" r="8" className="fill-[#1F3566]/85 dark:fill-[#8BA7D0]/85" />
          <path
            d="M42 71 C42 63, 70 63, 70 71"
            className="fill-[#1F3566]/75 dark:fill-[#8BA7D0]/75"
          />
          {/* Verified badge */}
          <circle cx="80" cy="64" r="10.5" className="fill-[#FFB020]" />
          <path
            d="M76 64 L79 67 L85 61"
            fill="none"
            strokeWidth="2.3"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="stroke-[#142344]"
          />
        </svg>
      );
  }
};

export const DashboardSummaryCard: React.FC<DashboardSummaryCardProps> = ({
  title,
  description,
  value,
  footerText,
  footerBadge,
  icon: Icon,
  illustration,
  accent = 'navy',
  to,
  className = '',
}) => {
  const style = ACCENT_STYLES[accent];
  const isNavigable = Boolean(to && to !== '#');

  const innerContent = (
    <>
      {/* Subtle top-right corner wash & bottom-right ambient glow */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-8 -right-8 w-24 h-24 sm:w-28 sm:h-28 rounded-full ${style.cornerWash}`}
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -bottom-8 -right-6 w-32 h-28 sm:w-36 sm:h-32 rounded-full blur-xl ${style.bottomGlow}`}
      />

      {/* Top & Middle Body */}
      <div className="relative z-10 p-3 sm:p-4 pb-2 sm:pb-3 lg:px-4 lg:pt-3.5 lg:pb-2 xl:px-5 xl:pt-3.5 xl:pb-2 flex-1 flex flex-col justify-between">
        {/* Band 1: Header (Icon tile + Title & Description) */}
        <div className="flex items-start gap-2.5 sm:gap-3 min-w-0">
          <div className="w-9 h-9 min-[380px]:w-11 min-[380px]:h-11 sm:w-12 sm:h-12 lg:w-11 lg:h-11 rounded-xl sm:rounded-2xl bg-[#142344] dark:bg-[#1B2C52] dark:border dark:border-[#2C4375] text-[#FAF3E3] dark:text-[#FFB020] flex items-center justify-center shrink-0 shadow-xs">
            <Icon className="w-4 h-4 min-[380px]:w-5 min-[380px]:h-5 sm:w-6 sm:h-6 lg:w-5 lg:h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <h3 className="font-display text-[13px] min-[380px]:text-sm sm:text-[15px] font-extrabold text-[#142344] dark:text-[#FAF3E3] leading-tight line-clamp-2">
              {title}
            </h3>
            <p className="text-[10px] min-[380px]:text-[11px] sm:text-xs text-[#556585] dark:text-[#98A7C4] leading-snug mt-0.5 line-clamp-2">
              {description}
            </p>
          </div>
        </div>

        {/* Band 2: Hero Metric + Lower-Right Thematic SVG Illustration */}
        <div className="relative mt-3 sm:mt-4 lg:mt-2.5 flex items-end justify-between min-h-[58px] min-[380px]:min-h-[68px] sm:min-h-[78px] lg:min-h-[64px]">
          <div className="relative z-10 font-display text-3xl min-[380px]:text-4xl sm:text-[42px] lg:text-[38px] font-black text-[#142344] dark:text-[#FAF3E3] leading-none tracking-tight tabular-nums">
            {value}
          </div>
          <div className="pointer-events-none select-none absolute -right-1 -bottom-2 w-[66px] h-[66px] min-[380px]:w-[80px] min-[380px]:h-[80px] sm:w-[92px] sm:h-[92px] lg:w-[80px] lg:h-[80px] transition-transform duration-300 group-hover:scale-105">
            <SummaryCardIllustrationGraphic variant={illustration} />
          </div>
        </div>
      </div>

      {/* Band 3: Footer Strip */}
      <div className="relative z-10 px-3 py-2 sm:px-4 sm:py-2.5 lg:py-2 border-t border-[#E0CFAF]/80 dark:border-[#243966] bg-[#F3E5C6]/45 dark:bg-[#0B152B]/50 flex items-center justify-between gap-1.5">
        <div className="flex items-center gap-1.5 min-w-0 flex-1">
          <Info className="w-3.5 h-3.5 text-[#556585] dark:text-[#8B9DBB] shrink-0" />
          {footerBadge !== undefined && (
            <span
              className={`inline-flex items-center justify-center px-1.5 py-0.5 rounded-full text-[10px] font-extrabold leading-none shrink-0 tabular-nums ${style.badge}`}
            >
              {footerBadge}
            </span>
          )}
          <span className="text-[10px] min-[380px]:text-[11px] sm:text-xs font-medium text-[#4D5F82] dark:text-[#B8C4DC] truncate">
            {footerText}
          </span>
        </div>

        {isNavigable && (
          <span
            aria-hidden="true"
            className="w-6 h-6 sm:w-7 sm:h-7 lg:w-6 lg:h-6 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FAF3E3] group-hover:bg-[#FFB020] group-hover:text-[#142344] dark:group-hover:bg-[#FFB020] dark:group-hover:text-[#0B152B] flex items-center justify-center shrink-0 transition-colors"
          >
            <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
          </span>
        )}
      </div>
    </>
  );

  const cardClassName = `group relative overflow-hidden rounded-[20px] sm:rounded-3xl bg-[#FAF3E3] dark:bg-[#101D38] border border-[#E0CFAF] dark:border-[#263C6E] shadow-[0_10px_26px_-16px_rgba(20,35,68,0.22)] hover:border-[#142344]/40 dark:hover:border-[#FFB020]/60 hover:-translate-y-0.5 transition-all flex flex-col justify-between min-w-0 ${className}`;

  if (isNavigable && to) {
    return (
      <Link to={to} className={cardClassName}>
        {innerContent}
      </Link>
    );
  }

  return <div className={cardClassName}>{innerContent}</div>;
};
