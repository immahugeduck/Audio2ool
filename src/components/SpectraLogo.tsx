import React from 'react';

interface SpectraLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

const SIZE_MAP = {
  sm: { icon: 28, title: 'text-[15px]', gap: 'gap-2.5' },
  md: { icon: 32, title: 'text-[17px]', gap: 'gap-2.5' },
  lg: { icon: 44, title: 'text-xl', gap: 'gap-3.5' },
} as const;

/**
 * Bespoke geometric emblem for Spectra Lab.
 * Architectural aperture framing five calibrated harmonic spectrum bars
 * crowned by a Signal Gold fundamental peak and fine acoustic reticle.
 */
export const SpectraLogo: React.FC<SpectraLogoProps> = ({
  size = 'md',
  showWordmark = true,
  className = '',
}) => {
  const cfg = SIZE_MAP[size];

  return (
    <div className={`inline-flex items-center ${cfg.gap} select-none shrink-0 ${className}`}>
      <svg
        width={cfg.icon}
        height={cfg.icon}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        aria-hidden="true"
        className="shrink-0"
      >
        {/* Machined outer housing */}
        <rect
          x="1"
          y="1"
          width="38"
          height="38"
          rx="10"
          fill="var(--logo-bg)"
          stroke="var(--logo-border)"
          strokeWidth="1.25"
        />

        {/* Subtle inner optical reticle line (0 dB reference axis) */}
        <line
          x1="7.5"
          y1="25.5"
          x2="32.5"
          y2="25.5"
          stroke="var(--logo-grid)"
          strokeWidth="1"
          strokeLinecap="round"
        />

        {/* Precision corner calibration ticks */}
        <path
          d="M7.5 11.5V9.5C7.5 8.95 7.95 8.5 8.5 8.5H10.5M32.5 11.5V9.5C32.5 8.95 32.05 8.5 31.5 8.5H29.5"
          stroke="var(--logo-grid)"
          strokeWidth="1.1"
          strokeLinecap="round"
        />

        {/* Harmonic Bar 1 (Sub-bass) */}
        <rect
          x="9.5"
          y="21.5"
          width="3"
          height="9"
          rx="1.5"
          fill="var(--logo-bar-muted)"
        />

        {/* Harmonic Bar 2 (Low-mid) */}
        <rect
          x="14"
          y="15.5"
          width="3"
          height="15"
          rx="1.5"
          fill="var(--logo-bar)"
        />

        {/* Fundamental Peak Bar 3 (Signal Gold signature crest) */}
        <rect
          x="18.5"
          y="9.5"
          width="3"
          height="21"
          rx="1.5"
          fill="var(--accent)"
        />
        {/* Calibrated peak-hold cap */}
        <rect
          x="18.5"
          y="6.75"
          width="3"
          height="1.5"
          rx="0.75"
          fill="var(--accent)"
          opacity="0.85"
        />

        {/* Harmonic Bar 4 (Presence) */}
        <rect
          x="23"
          y="14"
          width="3"
          height="16.5"
          rx="1.5"
          fill="var(--logo-bar)"
        />

        {/* Harmonic Bar 5 (Air / Treble) */}
        <rect
          x="27.5"
          y="19.5"
          width="3"
          height="11"
          rx="1.5"
          fill="var(--logo-bar-muted)"
        />
      </svg>

      {showWordmark && (
        <span
          className={`font-display ${cfg.title} font-semibold tracking-[-0.025em] leading-none text-text whitespace-nowrap shrink-0`}
        >
          Spectra<span className="text-accent font-medium ml-1">Lab</span>
        </span>
      )}
    </div>
  );
};
