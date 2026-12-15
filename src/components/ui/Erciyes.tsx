import React from 'react';

/** Logo: karlı zirve. */
export const PeakMark: React.FC<{ className?: string }> = ({ className = 'h-9 w-9' }) => (
  <svg viewBox="0 0 32 32" aria-hidden="true" className={className}>
    <rect width="32" height="32" rx="8" fill="#ffffff" />
    <path d="M16 11V3.5" stroke="#b2b2b2" strokeWidth="1.4" strokeLinecap="round" />
    <path d="M16.6 3.2 22 5.4l-5.4 2.2Z" fill="#e30613" />
    <path d="M3.5 26.5 16 9.5l12.5 17Z" fill="#1f3685" />
    <path d="m16 9.5 5 6.8-2.8-.8-2.1 2.8-2.4-2.5-2.7.5Z" fill="#dfe8f9" />
  </svg>
);

/** Rotadaki duraklar, dağın çizimiyle aynı koordinat düzleminde. */
const CAMPS = [
  { x: 742, y: 246 },
  { x: 836, y: 166 },
  { x: 940, y: 74 },
];

interface ErciyesSceneProps {
  /** Verilirse dağa tırmanış rotası çizilir ve bu durak vurgulanır (1-3) */
  step?: 1 | 2 | 3;
  className?: string;
}

/**
 * Kışın Erciyes, üniversite logosunun renkleriyle. Işık sağdan gelir. Çizim saydam zeminlidir ve sol
 * kenarda incelerek biter; gökyüzünü kapsayıcının .bg-winter sınıfı verir.
 */
export const ErciyesScene: React.FC<ErciyesSceneProps> = ({ step, className = '' }) => (
  <svg viewBox="0 0 1200 300" aria-hidden="true" className={className}>
    <circle cx="1092" cy="148" r="46" fill="#f4f8ff" />

    {/* Uzak sırtlar */}
    <path
      d="M300 300 C420 262 500 252 590 232 C650 218 700 226 770 214 L1010 208 C1080 190 1130 204 1200 178 V300Z"
      fill="#8eabdc"
    />

    {/* Dağın gövdesi ve sağdan ışık alan yüzü */}
    <path
      d="M400 300 C560 284 660 252 748 196 C800 160 846 118 884 86 C900 72 908 78 920 66 C930 54 946 52 956 64 C966 74 976 72 988 84 C1030 124 1070 168 1124 204 C1152 222 1176 230 1200 238 V300Z"
      fill="#1c3279"
    />
    <path
      d="M943 56 C950 55 953 60 956 64 C966 74 976 72 988 84 C1030 124 1070 168 1124 204 C1152 222 1176 230 1200 238 V300 H1010 C1004 262 968 236 972 196 C976 160 946 130 950 98Z"
      fill="#3f63b5"
    />

    {/* Kar örtüsü */}
    <path
      d="M884 86 C900 72 908 78 920 66 C927 57 936 54 943 56 L950 98 L956 138 L938 118 L922 152 L906 124 L880 158 L872 130 L836 152 C854 114 870 98 884 86Z"
      fill="#c3d4f0"
    />
    <path
      d="M943 56 C950 55 953 60 956 64 C966 74 976 72 988 84 C1010 104 1030 126 1050 146 L1018 136 L1012 164 L988 130 L974 156 L956 138 L950 98Z"
      fill="#ffffff"
    />

    {/* Ön tepeler */}
    <path
      d="M180 300 C360 282 480 270 600 268 C720 266 800 284 900 270 C1010 254 1090 240 1200 252 V300Z"
      fill="#c9d9f2"
    />
    <path d="M520 300 C680 286 820 292 940 286 C1060 280 1130 268 1200 272 V300Z" fill="#eef4fd" />

    {/* Zirvedeki bayrak */}
    <path d="M957 66V14" stroke="#ffffff" strokeWidth="3.5" strokeLinecap="round" />
    <path d="M959 14 996 25 959 37Z" fill="#e30613" />

    {step && (
      <g>
        <path
          d="M742 246 C796 238 764 196 836 166 C892 144 876 104 940 74"
          fill="none"
          stroke="#ffffff"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeDasharray="1 9"
        />
        {CAMPS.map((camp, index) => {
          const number = index + 1;
          const reached = number <= step;
          return (
            <g key={number}>
              {number === step && (
                <circle cx={camp.x} cy={camp.y} r="25" fill="#ffffff" opacity="0.3" />
              )}
              <circle
                cx={camp.x}
                cy={camp.y}
                r="16"
                fill={number === step ? '#e30613' : reached ? '#ffffff' : '#1f3685'}
                stroke="#ffffff"
                strokeWidth="2.5"
              />
              <text
                x={camp.x}
                y={camp.y + 6.5}
                textAnchor="middle"
                fontSize="18"
                fontWeight="700"
                fill={reached && number !== step ? '#1f3685' : '#ffffff'}
                className="font-display"
              >
                {number}
              </text>
            </g>
          );
        })}
      </g>
    )}
  </svg>
);
