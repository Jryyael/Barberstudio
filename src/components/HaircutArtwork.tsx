import React from 'react';
import type { HairStyleIllustration } from '../types';

interface HaircutArtworkProps {
  variant: HairStyleIllustration;
  className?: string;
}

/**
 * Ilustraciones SVG vectoriales estilo relieve grecorromano en mármol oscuro y oro antiguo.
 */
export const HaircutArtwork: React.FC<HaircutArtworkProps> = ({ variant, className = '' }) => {
  const labelMap: Record<HairStyleIllustration, string> = {
    'low-fade': 'I. LOW DROP FADE',
    'mid-fade': 'II. MID SKIN FADE',
    taper: 'III. BLOWOUT TAPER',
    mullet: 'IV. BURST MULLET',
    crop: 'V. FRENCH CROP',
    'beard-ritual': 'VI. RITUAL IMPERIAL',
  };

  const label = labelMap[variant];

  return (
    <div
      className={`relative overflow-hidden rounded-xl bg-gradient-to-br from-[#18181D] via-[#121216] to-[#09090B] border border-[#D4AF37]/25 ${className}`}
    >
      <svg
        viewBox="0 0 280 180"
        className="w-full h-full block"
        role="img"
        aria-label={`Ilustración clásica de estilo ${label}`}
      >
        <defs>
          <linearGradient id={`marble-bg-${variant}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.16" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.01" />
          </linearGradient>
          <linearGradient id={`fade-skin-${variant}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#F5EFE0" stopOpacity="0.9" />
            <stop offset="55%" stopColor="#D4AF37" stopOpacity="0.45" />
            <stop offset="100%" stopColor="#121216" stopOpacity="0.1" />
          </linearGradient>
        </defs>

        <rect width="280" height="180" fill={`url(#marble-bg-${variant})`} />
        <g stroke="#D4AF37" strokeOpacity="0.1" strokeWidth="0.7">
          <line x1="0" y1="36" x2="280" y2="36" />
          <line x1="0" y1="90" x2="280" y2="90" />
          <line x1="0" y1="144" x2="280" y2="144" />
          <line x1="70" y1="0" x2="70" y2="180" />
          <line x1="210" y1="0" x2="210" y2="180" />
        </g>

        <path
          d="M10 22 L10 10 L22 10 M258 10 L270 10 L270 22 M10 158 L10 170 L22 170 M258 170 L270 170 L270 158"
          fill="none"
          stroke="#D4AF37"
          strokeOpacity="0.45"
          strokeWidth="1.1"
        />

        <text
          x="18"
          y="25"
          fill="#F3E5AB"
          fontSize="9.5"
          fontWeight="700"
          letterSpacing="2.2"
          fontFamily="Cinzel, serif"
        >
          {label}
        </text>

        <g transform="translate(86, 28)">
          <path
            d="M36 112 L36 142 L74 142 L74 112"
            fill="#18181D"
            stroke="#AA7C11"
            strokeOpacity="0.55"
            strokeWidth="1.4"
          />

          <path
            d="M26 54 C26 24, 88 22, 92 58 C95 84, 84 112, 58 118 C36 122, 24 102, 26 82 Z"
            fill="#121216"
            stroke="#D4AF37"
            strokeOpacity="0.65"
            strokeWidth="1.6"
          />

          <path
            d="M44 74 C38 72, 36 86, 44 88"
            fill="none"
            stroke="#D4AF37"
            strokeOpacity="0.65"
            strokeWidth="1.6"
            strokeLinecap="round"
          />

          {variant === 'crop' && (
            <path
              d="M28 52 C28 24, 86 20, 94 42 L98 48 L72 46 L52 50 L30 56 Z"
              fill="#F5EFE0"
              opacity="0.94"
            />
          )}

          {variant === 'mullet' && (
            <path
              d="M24 56 C20 22, 84 16, 94 44 C98 54, 80 54, 62 56 C44 58, 38 74, 34 98 C30 112, 20 118, 16 112 C20 96, 22 76, 24 56 Z"
              fill="#F5EFE0"
              opacity="0.94"
            />
          )}

          {variant !== 'crop' && variant !== 'mullet' && (
            <path
              d="M28 54 C26 20, 74 14, 96 34 C102 40, 96 50, 78 48 C58 46, 44 52, 30 62 Z"
              fill="#F5EFE0"
              opacity="0.94"
            />
          )}

          {variant === 'low-fade' && (
            <path
              d="M26 62 C36 68, 48 76, 50 96 L28 96 Z"
              fill={`url(#fade-skin-${variant})`}
            />
          )}
          {variant === 'mid-fade' && (
            <path
              d="M26 52 C42 54, 58 64, 58 98 L28 98 Z"
              fill={`url(#fade-skin-${variant})`}
            />
          )}
          {variant === 'taper' && (
            <path
              d="M26 68 C34 72, 38 88, 38 102 L26 102 Z"
              fill={`url(#fade-skin-${variant})`}
            />
          )}

          <path
            d={
              variant === 'mullet'
                ? 'M34 62 C52 58, 56 84, 38 92'
                : variant === 'mid-fade'
                ? 'M26 56 C44 58, 56 68, 60 88'
                : 'M26 66 C40 70, 48 80, 48 96'
            }
            fill="none"
            stroke="#D4AF37"
            strokeWidth="1.9"
            strokeDasharray="4 3"
          />

          {variant === 'beard-ritual' && (
            <path
              d="M52 84 C64 92, 82 90, 90 80 C88 104, 72 122, 52 118 C46 114, 46 98, 52 84 Z"
              fill="#D4AF37"
              fillOpacity="0.22"
              stroke="#D4AF37"
              strokeWidth="1.6"
            />
          )}
        </g>

        <g transform="translate(216, 126)" opacity="0.9">
          <circle
            cx="24"
            cy="20"
            r="17"
            fill="#09090B"
            stroke="#D4AF37"
            strokeOpacity="0.65"
            strokeWidth="1.1"
          />
          <path
            d="M17 26 L31 14 M20 14 L28 26"
            stroke="#F3E5AB"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </g>
      </svg>
    </div>
  );
};
