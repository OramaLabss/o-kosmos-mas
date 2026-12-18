export function StorySkyBackdrop() {
  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden="true">
      <svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" className="h-full w-full">
        <defs>
          <radialGradient id="crescent-moon-aura" cx="50%" cy="50%" r="50%">
            <stop offset="0%" stopColor="#FDE68A" stopOpacity="0.4" />
            <stop offset="55%" stopColor="#FBBF24" stopOpacity="0.14" />
            <stop offset="100%" stopColor="#1B3670" stopOpacity="0" />
          </radialGradient>
        </defs>
        <g fill="#F8FAFC" opacity="0.6">
          <circle cx="68" cy="128" r="1.4" />
          <circle cx="145" cy="64" r="1.8" />
          <circle cx="310" cy="86" r="1.6" />
          <circle cx="520" cy="58" r="1.9" />
          <circle cx="775" cy="72" r="1.6" />
          <circle cx="1015" cy="68" r="1.7" />
          <circle cx="1220" cy="74" r="1.6" />
          <circle cx="1378" cy="158" r="1.5" />
        </g>
        <g fill="#FDE68A">
          <path
            d="M0,-10 Q1.8,-1.8 10,0 Q1.8,1.8 0,10 Q-1.8,1.8 -10,0 Q-1.8,-1.8 0,-10 Z"
            transform="translate(115, 92) scale(1)"
            opacity="0.9"
          />
          <path
            d="M0,-10 Q1.8,-1.8 10,0 Q1.8,1.8 0,10 Q-1.8,1.8 -10,0 Q-1.8,-1.8 0,-10 Z"
            transform="translate(468, 96) scale(0.9)"
            opacity="0.85"
          />
          <path
            d="M0,-10 Q1.8,-1.8 10,0 Q1.8,1.8 0,10 Q-1.8,1.8 -10,0 Q-1.8,-1.8 0,-10 Z"
            transform="translate(952, 114) scale(1)"
            opacity="0.9"
          />
        </g>
        <circle cx="1312" cy="112" r="92" fill="url(#crescent-moon-aura)" />
        <path
          d="M1324,78 A32,32 0 1,0 1344,136 A26,26 0 1,1 1324,78 Z"
          fill="#FDE68A"
          opacity="0.8"
        />
      </svg>

      <svg
        viewBox="0 0 1440 240"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 z-0 h-36 w-full opacity-40 md:h-48"
      >
        <path
          d="M0,165 Q240,115 480,155 T960,145 T1440,120 L1440,240 L0,240 Z"
          fill="#0A1533"
        />
        <path d="M0,200 Q320,160 680,195 T1440,180 L1440,240 L0,240 Z" fill="#060D20" />
        <g transform="translate(1110, 62)">
          <polygon points="105,0 0,34 210,34" fill="#172B59" />
          <rect x="8" y="34" width="194" height="10" fill="#112046" />
          <rect x="20" y="44" width="13" height="62" fill="#172B59" />
          <rect x="49" y="44" width="13" height="62" fill="#172B59" />
          <rect x="78" y="44" width="13" height="62" fill="#172B59" />
          <rect x="119" y="44" width="13" height="62" fill="#172B59" />
          <rect x="148" y="44" width="13" height="62" fill="#172B59" />
          <rect x="177" y="44" width="13" height="62" fill="#172B59" />
          <rect x="0" y="106" width="210" height="14" fill="#0D1A3A" />
        </g>
      </svg>
    </div>
  );
}
