export function ProfileSwitchBackdrop() {
  return (
    <>
      {/* Sunlit Aegean sky clouds & subtle twinkling 4-point stars */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 z-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 420"
          preserveAspectRatio="xMidYMin slice"
          className="h-[300px] w-full sm:h-[380px]"
        >
          {/* Soft puffy white clouds */}
          <path
            d="M120,108 C120,94 132,84 146,86 C154,68 176,60 194,70 C206,62 224,66 230,80 C244,82 254,94 252,108 Z"
            fill="#FFFFFF"
            opacity="0.92"
          />
          <path
            d="M-18,220 C-18,200 0,186 20,188 C32,164 64,158 84,174 C98,168 118,176 124,192 C142,194 154,208 152,222 Z"
            fill="#FFFFFF"
            opacity="0.95"
          />
          <path
            d="M1135,126 C1135,113 1146,104 1159,106 C1168,88 1192,82 1208,94 C1220,88 1236,94 1242,108 C1255,110 1264,120 1262,132 Z"
            fill="#FFFFFF"
            opacity="0.9"
          />
          <path
            d="M1282,216 C1282,196 1300,182 1320,184 C1334,158 1370,152 1392,170 C1408,162 1430,170 1438,188 C1454,192 1462,206 1460,220 Z"
            fill="#FFFFFF"
            opacity="0.95"
          />

          {/* Subtle twinkling golden 4-point stars */}
          <g fill="#FBBF24" opacity="0.72">
            <path d="M350,74 L354,84 L364,88 L354,92 L350,102 L346,92 L336,88 L346,84 Z" />
            <path d="M1040,66 L1043,74 L1051,77 L1043,80 L1040,88 L1037,80 L1029,77 L1037,74 Z" />
            <path d="M268,158 L270.5,164.5 L277,167 L270.5,169.5 L268,176 L265.5,169.5 L259,167 L265.5,164.5 Z" />
            <path d="M1110,188 L1112.5,194.5 L1119,197 L1112.5,199.5 L1110,206 L1107.5,199.5 L1101,197 L1107.5,194.5 Z" />
          </g>
        </svg>
      </div>

      {/* Illustrated Santorini blue-domed village in bottom-left */}
      <img
        src="/images/mythiko/scene_santorini_corner.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-0 left-0 z-0 w-[260px] object-contain sm:w-[360px] lg:w-[440px]"
      />
    </>
  );
}
