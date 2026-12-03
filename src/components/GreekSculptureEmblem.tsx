import React from 'react';

interface GreekSculptureEmblemProps {
  className?: string;
}

/**
 * Emblema escultórico grecorromano en mármol oscuro y filigrana oro antiguo.
 */
export const GreekSculptureEmblem: React.FC<GreekSculptureEmblemProps> = ({ className = '' }) => {
  return (
    <svg
      viewBox="0 0 320 360"
      className={className}
      role="img"
      aria-label="Emblema escultórico grecorromano en mármol y oro antiguo"
    >
      <defs>
        <linearGradient id="imperialGold" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#F3E5AB" />
          <stop offset="50%" stopColor="#D4AF37" />
          <stop offset="100%" stopColor="#AA7C11" />
        </linearGradient>
        <linearGradient id="marbleBustGrad" x1="20%" y1="0%" x2="85%" y2="100%">
          <stop offset="0%" stopColor="#F5EFE0" stopOpacity="0.96" />
          <stop offset="48%" stopColor="#D4D4D8" stopOpacity="0.86" />
          <stop offset="100%" stopColor="#3F3F46" stopOpacity="0.95" />
        </linearGradient>
        <linearGradient id="marblePedestalGrad" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#1E1E24" />
          <stop offset="48%" stopColor="#D4AF37" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#121216" />
        </linearGradient>
        <radialGradient id="haloGlow" cx="50%" cy="42%" r="48%">
          <stop offset="0%" stopColor="#D4AF37" stopOpacity="0.22" />
          <stop offset="100%" stopColor="#09090B" stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Halo dorado */}
      <circle cx="160" cy="150" r="145" fill="url(#haloGlow)" />

      {/* Arco arquitectónico clásico doble en oro */}
      <circle
        cx="160"
        cy="152"
        r="128"
        fill="none"
        stroke="url(#imperialGold)"
        strokeOpacity="0.32"
        strokeWidth="1.2"
      />
      <circle
        cx="160"
        cy="152"
        r="116"
        fill="none"
        stroke="#F3E5AB"
        strokeOpacity="0.28"
        strokeWidth="0.8"
        strokeDasharray="3 5"
      />

      {/* Columnas jónicas estriadas laterales */}
      <g stroke="url(#imperialGold)" strokeOpacity="0.32" strokeWidth="0.9">
        <line x1="28" y1="68" x2="28" y2="292" />
        <line x1="34" y1="78" x2="34" y2="282" />
        <line x1="292" y1="68" x2="292" y2="292" />
        <line x1="286" y1="78" x2="286" y2="282" />
        <line x1="20" y1="68" x2="42" y2="68" />
        <line x1="278" y1="68" x2="300" y2="68" />
        <line x1="20" y1="292" x2="42" y2="292" />
        <line x1="278" y1="292" x2="300" y2="292" />
      </g>

      {/* Rama de laurel imperial */}
      <g
        fill="none"
        stroke="url(#imperialGold)"
        strokeOpacity="0.72"
        strokeWidth="1.4"
        strokeLinecap="round"
      >
        <path d="M84 252 C110 278, 210 278, 236 252" />
        <path d="M98 258 L88 248 M116 266 L108 254 M136 271 L130 258 M184 271 L190 258 M204 266 L212 254 M222 258 L232 248" />
      </g>

      {/* Busto escultórico grecorromano */}
      <g transform="translate(68, 42)">
        <path
          d="M46 238 L138 238 L148 256 L36 256 Z"
          fill="url(#marblePedestalGrad)"
          stroke="url(#imperialGold)"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <rect
          x="58"
          y="224"
          width="68"
          height="14"
          rx="2"
          fill="#121216"
          stroke="#D4AF37"
          strokeOpacity="0.35"
          strokeWidth="1"
        />

        <path
          d="M34 224 C36 188, 60 172, 92 170 C124 172, 148 188, 150 224 Z"
          fill="#121216"
          stroke="#D4AF37"
          strokeOpacity="0.42"
          strokeWidth="1.2"
        />
        <path
          d="M54 176 C68 194, 114 198, 134 180 M44 202 C70 214, 112 214, 142 198"
          fill="none"
          stroke="#F3E5AB"
          strokeOpacity="0.22"
          strokeWidth="1"
        />

        <path
          d="M72 132 L70 176 C84 184, 102 184, 114 174 L112 136 Z"
          fill="url(#marbleBustGrad)"
          opacity="0.9"
        />

        <path
          d="M64 110 C54 102, 52 72, 64 52 C76 34, 108 30, 124 46 C132 54, 134 68, 134 76 L142 96 C143 99, 140 102, 134 103 L134 112 L130 116 L133 122 C131 128, 126 136, 114 139 C98 144, 78 134, 68 118 Z"
          fill="url(#marbleBustGrad)"
          stroke="#F3E5AB"
          strokeOpacity="0.5"
          strokeWidth="1.1"
        />

        <path
          d="M114 78 C120 77, 126 78, 129 80 M119 84 C122 84, 126 85, 128 86"
          fill="none"
          stroke="#09090B"
          strokeOpacity="0.65"
          strokeWidth="1.3"
          strokeLinecap="round"
        />
        <path
          d="M84 90 C78 90, 76 102, 82 106"
          fill="none"
          stroke="#09090B"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />

        <path
          d="M54 96 C46 78, 52 44, 74 30 C92 18, 122 22, 134 42 C138 49, 132 56, 124 54 C114 50, 104 56, 98 66 C90 74, 82 78, 72 86 C64 92, 62 104, 64 112 C58 108, 56 102, 54 96 Z"
          fill="#F5EFE0"
          stroke="#AA7C11"
          strokeOpacity="0.45"
          strokeWidth="1"
        />
        <path
          d="M66 48 C78 38, 96 36, 112 42 M60 66 C74 54, 92 52, 106 58 M58 82 C68 72, 78 70, 88 74"
          fill="none"
          stroke="#09090B"
          strokeOpacity="0.45"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      </g>

      <text
        x="160"
        y="334"
        textAnchor="middle"
        fill="#D4AF37"
        fillOpacity="0.88"
        fontSize="10"
        fontWeight="700"
        letterSpacing="4"
        fontFamily="Cinzel, serif"
      >
        ARS TONSORIS • BARBER STUDIO
      </text>
    </svg>
  );
};
