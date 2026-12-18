import { STEPPING_STONES } from './archipelagoLayout';

export function ArchipelagoBackdrop() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div
        className="absolute inset-x-0 top-0 h-56"
        style={{
          background:
            'linear-gradient(180deg, #E8F6FF 0%, #C7EAFE 48%, rgba(120,199,240,0) 100%)',
        }}
      />
      <svg
        viewBox="0 0 1440 320"
        preserveAspectRatio="none"
        className="absolute inset-x-0 top-12 h-52 w-full opacity-90"
      >
        {/* Puffy White Aegean Horizon Clouds */}
        <g fill="#FFFFFF" fillOpacity="0.88">
          <ellipse cx="140" cy="64" rx="85" ry="26" />
          <circle cx="110" cy="52" r="30" />
          <circle cx="155" cy="46" r="34" />
          <ellipse cx="520" cy="48" rx="95" ry="24" />
          <circle cx="490" cy="38" r="28" />
          <circle cx="545" cy="36" r="30" />
          <ellipse cx="1060" cy="58" rx="110" ry="28" />
          <circle cx="1015" cy="45" r="34" />
          <circle cx="1080" cy="40" r="38" />
          <ellipse cx="1330" cy="70" rx="90" ry="24" />
          <circle cx="1310" cy="56" r="30" />
        </g>
        {/* Gentle White Sea Ripples */}
        <path
          d="M40,210 Q180,195 320,210 T600,210 T880,210 T1160,210 T1440,210"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.32"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M0,265 Q210,250 420,265 T840,265 T1260,265 T1440,265"
          fill="none"
          stroke="#FFFFFF"
          strokeOpacity="0.24"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    </div>
  );
}

export function ArchipelagoSvgMap() {
  return (
    <>
      {/* Full-Bleed Illustrated Aegean Sea, Islands, Stepping Stones & Mount Olympus SVG */}
      <svg
        viewBox="0 0 1200 660"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full select-none"
      >
        <defs>
          <linearGradient id="aegean-sea-grad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#78C7F0" />
            <stop offset="52%" stopColor="#4BAFE3" />
            <stop offset="100%" stopColor="#2B8CC8" />
          </linearGradient>
          <linearGradient id="olympus-rock" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#B8C7D9" />
            <stop offset="100%" stopColor="#7C91AB" />
          </linearGradient>
        </defs>

        {/* Bright Distant Horizon Sky & Sea Line */}
        <rect x="0" y="0" width="1200" height="106" fill="#E8F6FF" />
        <rect x="0" y="70" width="1200" height="44" fill="#CBEBFE" opacity="0.7" />
        <rect x="0" y="106" width="1200" height="554" fill="url(#aegean-sea-grad)" />
        <line x1="0" y1="106" x2="1200" y2="106" stroke="#FFFFFF" strokeOpacity="0.6" strokeWidth="2" />

        {/* Distant Aegean Silhouette Isles along Horizon */}
        <path d="M180,106 Q230,86 285,106 Z" fill="#8CC9B8" opacity="0.65" />
        <path d="M620,106 Q665,92 710,106 Z" fill="#8CC9B8" opacity="0.55" />

        {/* Puffy Horizon Clouds */}
        <g fill="#FFFFFF" fillOpacity="0.92">
          <ellipse cx="115" cy="46" rx="70" ry="20" />
          <circle cx="95" cy="36" r="24" />
          <circle cx="132" cy="33" r="27" />
          <ellipse cx="445" cy="38" rx="68" ry="18" />
          <circle cx="430" cy="29" r="22" />
          <circle cx="465" cy="27" r="24" />
          <ellipse cx="835" cy="44" rx="75" ry="20" />
          <circle cx="812" cy="34" r="24" />
          <circle cx="852" cy="30" r="28" />
          <ellipse cx="1115" cy="52" rx="82" ry="22" />
          <circle cx="1095" cy="38" r="28" />
          <circle cx="1138" cy="40" r="26" />
        </g>

        {/* Gentle White Sea Ripples */}
        <g fill="none" stroke="#FFFFFF" strokeLinecap="round">
          <path d="M360,152 Q405,146 450,152" strokeOpacity="0.45" strokeWidth="2.5" />
          <path d="M510,286 Q565,279 620,286" strokeOpacity="0.4" strokeWidth="2.5" />
          <path d="M735,235 Q778,229 820,235" strokeOpacity="0.42" strokeWidth="2.5" />
          <path d="M375,355 Q415,349 455,355" strokeOpacity="0.38" strokeWidth="2.5" />
          <path d="M475,595 Q540,588 605,595" strokeOpacity="0.38" strokeWidth="3" />
          <path d="M740,598 Q795,592 850,598" strokeOpacity="0.35" strokeWidth="2.5" />
          <path d="M920,618 Q985,610 1050,618" strokeOpacity="0.35" strokeWidth="2.5" />
        </g>

        {/* Turquoise Lagoon Shallows Halo under All Islands */}
        <g fill="#7EE6EE" fillOpacity="0.36">
          <path d="M-20,165 C150,150 375,180 370,285 C365,375 305,405 320,490 C335,575 365,625 320,665 L-20,665 Z" />
          <ellipse cx="432" cy="534" rx="108" ry="62" />
          <ellipse cx="630" cy="444" rx="158" ry="118" />
          <ellipse cx="828" cy="526" rx="105" ry="62" />
          <path d="M845,255 C885,175 1030,145 1215,175 L1215,595 C1110,605 970,565 945,485 C925,425 830,340 845,255 Z" />
        </g>

        {/* Island 1: Left Harbor Peninsula & Olive Grove Cove (Term 1) */}
        <path
          d="M-15,180 C140,165 352,190 348,278 C344,352 268,365 282,448 C294,515 342,575 292,665 L-15,665 Z"
          fill="#F5DFAC"
          stroke="#D6B575"
          strokeWidth="3"
        />
        <path
          d="M-15,192 C125,180 326,202 322,272 C318,332 238,348 250,435 C262,510 302,568 255,665 L-15,665 Z"
          fill="#8CCB55"
        />
        <path
          d="M-15,245 C90,230 220,255 245,315 C210,360 155,395 190,480 C215,540 210,610 180,665 L-15,665 Z"
          fill="#73B53C"
          opacity="0.7"
        />

        {/* Island 2: Crete Maze Stepping-Stone Islet (Level 4) */}
        <ellipse cx="432" cy="530" rx="86" ry="48" fill="#F5DFAC" stroke="#D6B575" strokeWidth="3" />
        <ellipse cx="432" cy="524" rx="70" ry="36" fill="#8CCB55" />

        {/* Island 3: Center Term 2 Pattern Island (Level 5) */}
        <path
          d="M492,438 C492,368 565,332 636,332 C708,332 764,376 764,442 C764,508 702,540 632,540 C556,540 492,502 492,438 Z"
          fill="#F5DFAC"
          stroke="#D6B575"
          strokeWidth="3.5"
        />
        <path
          d="M510,435 C510,378 574,346 636,346 C698,346 746,386 746,438 C746,492 692,522 630,522 C564,522 510,486 510,435 Z"
          fill="#8CCB55"
        />
        <path
          d="M535,442 C565,412 635,410 698,432 C718,440 726,464 714,484 C686,508 584,514 540,480 C526,468 525,452 535,442 Z"
          fill="#73B53C"
          opacity="0.65"
        />

        {/* Island 4: Delphi Bay Islet (Level 6) */}
        <ellipse cx="828" cy="522" rx="84" ry="48" fill="#F5DFAC" stroke="#D6B575" strokeWidth="3" />
        <ellipse cx="828" cy="516" rx="68" ry="36" fill="#8CCB55" />

        {/* Island 5: Mount Olympus & Ithaca Archipelago (Term 3) */}
        <path
          d="M862,258 C886,192 990,164 1212,182 L1212,562 C1130,575 1030,545 1010,478 C992,418 932,378 898,342 C868,310 852,286 862,258 Z"
          fill="#F5DFAC"
          stroke="#D6B575"
          strokeWidth="3.5"
        />
        <path
          d="M878,258 C902,202 998,176 1212,194 L1212,538 C1136,548 1052,522 1032,464 C1012,404 950,368 914,332 C886,304 870,282 878,258 Z"
          fill="#8CCB55"
        />

        {/* Snow-Capped Mount Olympus Peak + Layered Marble Parthenon Temples */}
        <g transform="translate(918, 52)">
          {/* Distant Rear Mountain */}
          <polygon points="105,150 185,36 268,150" fill="#9DB1C9" />
          <polygon points="164,66 185,36 206,66 192,62 182,70 172,62" fill="#FFFFFF" />

          {/* Main Snow-Capped Mount Olympus Peak */}
          <polygon points="12,162 126,10 245,162" fill="url(#olympus-rock)" stroke="#64748B" strokeWidth="2" />
          {/* Highlight Ridge */}
          <polygon points="126,10 126,162 245,162" fill="#94A3B8" opacity="0.4" />
          {/* Crisp Snow Cap */}
          <polygon
            points="85,66 126,10 168,66 150,58 134,70 120,56 104,68"
            fill="#FFFFFF"
          />

          {/* Upper Marble Parthenon Sanctuary */}
          <g transform="translate(150, 74)">
            <polygon points="44,0 0,16 88,16" fill="#F8FAFC" stroke="#64748B" strokeWidth="1.5" />
            <rect x="6" y="16" width="76" height="5" fill="#E2E8F0" stroke="#64748B" strokeWidth="1" />
            <rect x="11" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
            <rect x="26" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
            <rect x="41" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
            <rect x="56" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
            <rect x="71" y="21" width="7" height="24" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
            <rect x="2" y="45" width="84" height="6" fill="#CBD5E1" stroke="#64748B" strokeWidth="1" />
          </g>

          {/* Lower Forefront Parthenon Temple */}
          <g transform="translate(178, 128)">
            <polygon points="48,0 0,18 96,18" fill="#FFFFFF" stroke="#475569" strokeWidth="1.8" />
            <rect x="6" y="18" width="84" height="6" fill="#E2E8F0" stroke="#475569" strokeWidth="1.2" />
            <rect x="10" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
            <rect x="26" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
            <rect x="44" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
            <rect x="62" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
            <rect x="78" y="24" width="8" height="28" fill="#FFFFFF" stroke="#475569" strokeWidth="1.2" />
            <rect x="0" y="52" width="96" height="7" fill="#CBD5E1" stroke="#475569" strokeWidth="1.2" />
          </g>

          {/* Broken Doric Columns on Olympus Foothills */}
          <g transform="translate(26, 134)">
            <rect x="0" y="26" width="48" height="6" rx="2" fill="#E2E8F0" stroke="#64748B" strokeWidth="1.2" />
            <rect x="6" y="4" width="8" height="22" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
            <rect x="4" y="2" width="12" height="4" fill="#F8FAFC" stroke="#64748B" strokeWidth="1" />
            <rect x="21" y="9" width="8" height="17" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
            <rect x="36" y="13" width="8" height="13" fill="#FFFFFF" stroke="#64748B" strokeWidth="1.2" />
          </g>
        </g>

        {/* Misty Olympus Clouds Framing Term 3 Zone */}
        <g fill="#FFFFFF" fillOpacity="0.72">
          <ellipse cx="900" cy="235" rx="52" ry="18" />
          <circle cx="885" cy="226" r="18" />
          <circle cx="918" cy="224" r="20" />
          <ellipse cx="1142" cy="296" rx="68" ry="22" />
          <circle cx="1125" cy="285" r="22" />
          <circle cx="1162" cy="288" r="20" />
          <ellipse cx="1015" cy="542" rx="60" ry="18" />
        </g>

        {/* Curved Cobblestone Stepping-Stone Trail Connecting Levels 1 -> 8 */}
        <path
          d="M 108,256 C 175,232 238,236 300,266 C 325,335 280,415 228,510 C 295,536 365,534 432,516 C 505,496 575,462 636,444 C 705,465 770,502 828,514 C 875,442 896,342 924,238 C 990,284 1052,356 1104,460"
          fill="none"
          stroke="#0B4F9C"
          strokeOpacity="0.22"
          strokeWidth="8"
          strokeDasharray="10 10"
          strokeLinecap="round"
        />
        {STEPPING_STONES.map((stone, idx) => (
          <g
            key={idx}
            transform={`translate(${stone.x}, ${stone.y}) rotate(${stone.rot})`}
          >
            <rect
              x={-stone.w / 2}
              y={-stone.h / 2 + 3}
              width={stone.w}
              height={stone.h}
              rx={7}
              fill="#B9B09A"
            />
            <rect
              x={-stone.w / 2}
              y={-stone.h / 2}
              width={stone.w}
              height={stone.h}
              rx={7}
              fill="#F3EFE2"
              stroke="#8E8572"
              strokeWidth="2"
            />
          </g>
        ))}

        {/* Tiny Illustrated Wooden Aegean Sailing Boats */}
        <g transform="translate(362, 212)">
          <path d="M0,18 L34,18 L28,26 L6,26 Z" fill="#9A5B2C" stroke="#5E3415" strokeWidth="1.5" />
          <line x1="17" y1="0" x2="17" y2="18" stroke="#5E3415" strokeWidth="2" />
          <path d="M18,2 Q29,9 26,16 L18,16 Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
          <path d="M16,4 Q8,10 10,16 L16,16 Z" fill="#FDE68A" />
        </g>
        <g transform="translate(748, 366) scale(0.92)">
          <path d="M0,18 L34,18 L28,26 L6,26 Z" fill="#9A5B2C" stroke="#5E3415" strokeWidth="1.5" />
          <line x1="17" y1="0" x2="17" y2="18" stroke="#5E3415" strokeWidth="2" />
          <path d="M18,2 Q29,9 26,16 L18,16 Z" fill="#FFFBEB" stroke="#D97706" strokeWidth="1.2" />
          <path d="M16,4 Q8,10 10,16 L16,16 Z" fill="#FDE68A" />
        </g>

        {/* Playful Leaping Aegean Dolphins in Coves */}
        <g transform="translate(210, 326)" opacity="0.82">
          <path
            d="M4,18 C10,4 28,2 38,14 C32,12 24,14 18,20 C14,24 10,20 4,18 Z"
            fill="#1D74D2"
            stroke="#0B4F9C"
            strokeWidth="1.5"
          />
          <path d="M16,8 L20,2 L23,8 Z" fill="#1D74D2" />
        </g>
        <g transform="translate(502, 570) scale(-1, 1)" opacity="0.78">
          <path
            d="M4,18 C10,4 28,2 38,14 C32,12 24,14 18,20 C14,24 10,20 4,18 Z"
            fill="#1D74D2"
            stroke="#0B4F9C"
            strokeWidth="1.5"
          />
          <path d="M16,8 L20,2 L23,8 Z" fill="#1D74D2" />
        </g>
      </svg>

      {/* Real Transparent Illustrated Greek Villages Layered onto the Islands */}
      <img
        src="/images/mythiko/scene_hills_left.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute -left-3 top-[86px] z-[5] w-[250px] select-none opacity-95"
        draggable={false}
      />
      <img
        src="/images/mythiko/scene_santorini_corner.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute bottom-0 left-0 z-[6] w-[235px] select-none"
        draggable={false}
      />
      <img
        src="/images/mythiko/scene_hills_right.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none absolute left-[42.5%] top-[244px] z-[6] w-[230px] select-none"
        draggable={false}
      />
    </>
  );
}
