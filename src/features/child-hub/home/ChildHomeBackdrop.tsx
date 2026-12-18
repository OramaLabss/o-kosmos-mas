export function ChildHomeBackdrop() {
  return (
    <>
      {/* Fluffy white SVG clouds along left and right edges */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-12 z-0 overflow-hidden"
      >
        <svg
          viewBox="0 0 1440 360"
          preserveAspectRatio="xMidYMin slice"
          className="h-[260px] w-full sm:h-[340px]"
        >
          <path
            d="M-24,132 C-24,114 -6,100 16,102 C28,78 60,72 82,88 C96,80 118,88 124,104 C142,106 154,120 152,134 Z"
            fill="#FFFFFF"
            opacity="0.34"
          />
          <path
            d="M28,236 C28,224 40,214 54,216 C64,200 88,196 102,208 C114,202 130,208 134,220 C148,222 156,232 154,242 Z"
            fill="#FFFFFF"
            opacity="0.26"
          />
          <path
            d="M1284,128 C1284,110 1302,96 1324,98 C1338,72 1374,64 1396,82 C1412,74 1434,82 1442,100 C1458,104 1466,118 1464,132 Z"
            fill="#FFFFFF"
            opacity="0.38"
          />
          <path
            d="M1260,256 C1260,242 1274,230 1290,232 C1302,214 1328,208 1344,222 C1358,216 1376,224 1382,238 C1396,240 1404,252 1402,262 Z"
            fill="#FFFFFF"
            opacity="0.28"
          />
        </svg>
      </div>

      {/* Smooth green sunlit meadow base strip */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 z-0 h-44 bg-gradient-to-t from-[#75B257] via-[#95CA69] to-transparent sm:h-56"
      />

      {/* Real illustrated Cycladic blue-domed villages & olive hills */}
      <img
        src="/images/mythiko/scene_hills_left.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute bottom-[58px] left-0 z-0 w-[220px] object-contain sm:bottom-[72px] sm:w-[340px] lg:w-[430px]"
      />
      <img
        src="/images/mythiko/scene_hills_right.png"
        alt=""
        aria-hidden="true"
        className="pointer-events-none select-none absolute right-0 bottom-[58px] z-0 w-[220px] object-contain sm:bottom-[72px] sm:w-[340px] lg:w-[430px]"
      />
    </>
  );
}
