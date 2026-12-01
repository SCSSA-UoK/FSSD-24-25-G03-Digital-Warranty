import React from 'react';

/**
 * Geometric background decorations for the Landing Hero section.
 * Strictly pointer-events-none and aria-hidden; responsive hiding prevents mobile overflow or clutter.
 */
export const HeroGeometricBackdrop: React.FC = () => {
  return (
    <div
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Top-right hollow navy arc */}
      <div className="hidden sm:block absolute -top-24 -right-24 w-64 h-64 lg:w-80 lg:h-80 rounded-full border-[22px] lg:border-[28px] border-[#142344] dark:border-[#2C4782] animate-float-slow" />

      {/* Mid-left warm cream / elevated navy circle */}
      <div className="hidden md:block absolute top-1/3 -left-16 w-36 h-36 rounded-full bg-[#FAF3E3] dark:bg-[#16274D] dark:border dark:border-[#2C4782]/60 opacity-90 animate-float-reverse" />

      {/* Bottom-left tilted deep navy pill */}
      <div className="hidden md:block absolute bottom-16 -left-10 w-36 h-16 rounded-full bg-[#142344] dark:bg-[#1E3566] dark:border dark:border-[#345190]/50 -rotate-18 shadow-sm" />

      {/* Bottom-right solid amber circle */}
      <div className="hidden sm:block absolute bottom-10 right-6 lg:right-14 w-20 h-20 lg:w-24 lg:h-24 rounded-full bg-[#FFB020] opacity-95 dark:shadow-[0_0_32px_rgba(255,176,32,0.22)] animate-float-slow" />

      {/* Small navy/amber accent dot top-left */}
      <div className="hidden lg:block absolute top-12 left-10 w-6 h-6 rounded-full bg-[#142344] dark:bg-[#FFB020]" />

      {/* Delicate geometric '+' crosses */}
      <svg
        className="hidden lg:block absolute top-24 left-1/4 w-5 h-5 text-[#142344]/35 dark:text-[#FAF3E3]/30"
        viewBox="0 0 20 20"
        fill="none"
      >
        <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>

      <svg
        className="hidden md:block absolute bottom-20 left-1/3 w-6 h-6 text-[#FFB020]"
        viewBox="0 0 24 24"
        fill="none"
      >
        <path d="M12 3V21M3 12H21" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
      </svg>

      <svg
        className="hidden lg:block absolute top-1/2 right-12 w-5 h-5 text-[#142344]/30 dark:text-[#FAF3E3]/30"
        viewBox="0 0 20 20"
        fill="none"
      >
        <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
};

/**
 * Geometric corner decorations clipped inside dark Navy (#142344) CTA & feature banners.
 */
export const NavyBannerDecor: React.FC = () => {
  return (
    <div
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Large amber quarter circle bottom-right */}
      <div className="absolute -bottom-16 -right-14 w-48 h-48 sm:w-56 sm:h-56 rounded-full bg-[#FFB020]/95" />

      {/* Hollow cream arc top-right */}
      <div className="hidden sm:block absolute -top-16 right-28 w-40 h-40 rounded-full border-[14px] border-[#FAF3E3]/15 dark:border-[#FAF3E3]/20" />

      {/* Soft navy-light pill bottom-left */}
      <div className="hidden md:block absolute -bottom-8 left-12 w-28 h-12 rounded-full bg-[#FAF3E3]/10 dark:bg-[#FAF3E3]/12 rotate-12" />

      {/* Subtle dotted grid top-left */}
      <svg
        className="hidden sm:block absolute top-5 left-6 w-20 h-12 text-[#FAF3E3]/15 dark:text-[#FAF3E3]/20"
        viewBox="0 0 80 48"
        fill="currentColor"
      >
        {[0, 16, 32, 48, 64].map((x) =>
          [0, 16, 32].map((y) => (
            <circle key={`${x}-${y}`} cx={x + 4} cy={y + 4} r="2" />
          ))
        )}
      </svg>

      {/* Amber '+' cross */}
      <svg
        className="hidden sm:block absolute top-8 right-12 w-5 h-5 text-[#FFB020]"
        viewBox="0 0 20 20"
        fill="none"
      >
        <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
};

/**
 * Subtle geometric accents for Auth & Public Verification pages.
 */
export const AuthGeometricBackdrop: React.FC = () => {
  return (
    <div
      className="pointer-events-none select-none absolute inset-0 overflow-hidden"
      aria-hidden="true"
    >
      {/* Top-right hollow navy circle */}
      <div className="hidden sm:block absolute -top-16 -right-16 w-48 h-48 rounded-full border-[18px] border-[#142344]/90 dark:border-[#2C4782] animate-float-slow" />

      {/* Bottom-left solid amber circle */}
      <div className="hidden sm:block absolute -bottom-10 -left-10 w-36 h-36 rounded-full bg-[#FFB020] opacity-90 dark:shadow-[0_0_32px_rgba(255,176,32,0.2)] animate-float-reverse" />

      {/* Soft cream pill top-left */}
      <div className="hidden md:block absolute top-14 left-10 w-24 h-10 rounded-full bg-[#FAF3E3] dark:bg-[#16274D] dark:border dark:border-[#2C4782]/60 -rotate-12 shadow-xs" />

      {/* Subtle '+' cross */}
      <svg
        className="hidden md:block absolute bottom-20 right-16 w-5 h-5 text-[#142344]/35 dark:text-[#FAF3E3]/30"
        viewBox="0 0 20 20"
        fill="none"
      >
        <path d="M10 2V18M2 10H18" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
      </svg>
    </div>
  );
};
