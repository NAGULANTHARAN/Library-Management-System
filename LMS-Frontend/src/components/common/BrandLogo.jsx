import React from 'react';

/**
 * Custom crisp SVG emblem for Readsify Digital Library.
 * Matches the forest-emerald (#143D30) and warm gold (#E5A93B) design system.
 */
export const ReadsifyMark = ({ className = 'w-9 h-9', variant = 'default' }) => {
  const isLightChip = variant === 'gold-chip';
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 64 64"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect
        width="64"
        height="64"
        rx="16"
        fill={isLightChip ? '#E5A93B' : '#143D30'}
      />
      <path
        d="M15 21.5C15 19.567 16.567 18 18.5 18H26.5C29.538 18 32 20.462 32 23.5V46C30.1 44.3 27.6 43.4 24.8 43.4H17.5C16.119 43.4 15 42.281 15 40.9V21.5Z"
        fill="#F7F8F2"
      />
      <path
        d="M49 21.5C49 19.567 47.433 18 45.5 18H37.5C34.462 18 32 20.462 32 23.5V46C33.9 44.3 36.4 43.4 39.2 43.4H46.5C47.881 43.4 49 42.281 49 40.9V21.5Z"
        fill={isLightChip ? '#FFF8E8' : '#E7EBE4'}
      />
      <path d="M32 23.5V46.5" stroke="#143D30" strokeWidth="2.2" strokeLinecap="round" />
      <path
        d="M38 18V33L41 30.2L44 33V18H38Z"
        fill={isLightChip ? '#143D30' : '#E5A93B'}
      />
      <path d="M19.5 25.5H27" stroke="#257A63" strokeWidth="2.2" strokeLinecap="round" opacity="0.7" />
      <path d="M19.5 30.5H27" stroke="#257A63" strokeWidth="2.2" strokeLinecap="round" opacity="0.45" />
      <path d="M19.5 35.5H25.5" stroke="#257A63" strokeWidth="2.2" strokeLinecap="round" opacity="0.35" />
    </svg>
  );
};

export const ReadsifyLogo = ({
  collapsed = false,
  subtitle = 'Digital Library',
  darkSurface = false,
  size = 'md'
}) => {
  const markSize = size === 'lg' ? 'w-11 h-11' : size === 'sm' ? 'w-8 h-8' : 'w-9 h-9';
  const titleSize = size === 'lg' ? 'text-2xl' : 'text-base';

  return (
    <div className={`flex items-center gap-2.5 min-w-0 ${collapsed ? 'mx-auto' : ''}`}>
      <ReadsifyMark
        className={`${markSize} flex-shrink-0 rounded-xl shadow-sm`}
        variant={darkSurface ? 'gold-chip' : 'default'}
      />
      {!collapsed && (
        <div className="leading-tight min-w-0">
          <span
            className={`font-editorial ${titleSize} font-bold tracking-tight block truncate ${
              darkSurface ? 'text-white' : 'text-[#143D30]'
            }`}
          >
            Readsify
          </span>
          {subtitle && (
            <span
              className={`text-[9px] uppercase font-bold tracking-widest block ${
                darkSurface ? 'text-emerald-200' : 'text-[#257A63]'
              }`}
            >
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
};

export const ReadsfyMark = ReadsifyMark;
export const ReadsfyLogo = ReadsifyLogo;
export const ReadifyMark = ReadsifyMark;
export const ReadifyLogo = ReadsifyLogo;
