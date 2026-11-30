import React from 'react';
import { useTheme, Theme } from '../context/ThemeContext';
import { Sun, Moon, Laptop, Check } from 'lucide-react';

/**
 * Compact Navbar Theme Toggle Button (Light/Dark switch)
 */
export const ThemeToggle: React.FC = () => {
  const { resolvedTheme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      className="p-2 text-[#142344] hover:text-[#142344] dark:bg-[#101D38] dark:text-[#FAF3E3] dark:hover:text-[#FFB020] hover:bg-[#EFE2C8] dark:hover:bg-[#16274B] rounded-full transition cursor-pointer border border-[#DFCFAE] dark:border-[#2C4375] dark:hover:border-[#FFB020]/60"
      title={`Switch to ${resolvedTheme === 'dark' ? 'Linen Editorial Light' : 'Midnight Navy Dark'} Mode`}
      aria-label="Toggle theme"
    >
      {resolvedTheme === 'dark' ? (
        <Sun className="w-4.5 h-4.5 text-[#FFB020] animate-in spin-in-180 duration-200" />
      ) : (
        <Moon className="w-4.5 h-4.5 text-[#142344] animate-in spin-in-180 duration-200" />
      )}
    </button>
  );
};

/**
 * Full Theme Settings Card with Light, Dark, and System Default options
 */
export const ThemeSettingsCard: React.FC = () => {
  const { theme, resolvedTheme, setTheme } = useTheme();

  const options: { id: Theme; label: string; desc: string; icon: React.ComponentType<{ className?: string }> }[] = [
    {
      id: 'light',
      label: 'Light Mode',
      desc: 'Warm linen and deep navy editorial contrast for bright workspaces',
      icon: Sun,
    },
    {
      id: 'dark',
      label: 'Dark Mode',
      desc: 'Deep midnight navy palette designed for low-light focus and comfort',
      icon: Moon,
    },
    {
      id: 'system',
      label: 'System Default',
      desc: 'Automatically matches your computer or browser appearance preference',
      icon: Laptop,
    },
  ];

  return (
    <div className="bg-[#FAF3E3] dark:bg-[#101D38] rounded-3xl border border-[#E0CFAF] dark:border-[#263C6E] shadow-xs p-6 space-y-4 transition-colors">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-[#E5D6B8] dark:border-[#243966]">
        <div>
          <h3 className="font-display text-base font-bold text-[#142344] dark:text-[#FAF3E3]">Appearance &amp; Theme</h3>
          <p className="text-xs text-[#556585] dark:text-[#98A7C4]">
            Customize how WarranTrack looks on this device across all pages and tables
          </p>
        </div>
        <span className="text-xs font-bold px-3 py-1 rounded-full bg-[#EFE2C8] dark:bg-[#1B2C52] text-[#142344] dark:text-[#FFB020] border border-[#D6C39E] dark:border-[#2B4378] self-start sm:self-auto">
          Current: {resolvedTheme === 'dark' ? 'Midnight Navy Dark' : 'Linen Editorial Light'}
        </span>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {options.map((opt) => {
          const Icon = opt.icon;
          const isSelected = theme === opt.id;

          return (
            <button
              key={opt.id}
              type="button"
              onClick={() => setTheme(opt.id)}
              className={`p-4 rounded-2xl border text-left transition flex flex-col justify-between gap-3 relative cursor-pointer ${
                isSelected
                  ? 'border-[#142344] bg-[#F3E5C6] dark:bg-[#1B2C52] dark:border-[#FFB020] ring-2 ring-[#FFB020]/40 shadow-xs'
                  : 'border-[#E0CFAF] dark:border-[#243966] hover:border-[#CBB792] dark:hover:border-[#3A5694] bg-[#F6ECDA] dark:bg-[#101D38]'
              }`}
            >
              <div className="flex items-center justify-between w-full">
                <div className={`p-2 rounded-xl ${
                  isSelected
                    ? 'bg-[#142344] dark:bg-[#FFB020] text-[#FFB020] dark:text-[#142344]'
                    : 'bg-[#E8D8B8] dark:bg-[#1B2C52] text-[#36486B] dark:text-[#B8C4DC]'
                }`}>
                  <Icon className="w-4 h-4" />
                </div>
                {isSelected && (
                  <div className="w-5 h-5 rounded-full bg-[#FFB020] text-[#142344] flex items-center justify-center shrink-0">
                    <Check className="w-3 h-3 stroke-[3]" />
                  </div>
                )}
              </div>

              <div>
                <div className="text-sm font-bold text-[#142344] dark:text-[#FAF3E3]">{opt.label}</div>
                <div className="text-xs text-[#556585] dark:text-[#98A7C4] mt-0.5 leading-snug">{opt.desc}</div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};
