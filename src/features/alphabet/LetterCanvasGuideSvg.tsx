import type { StrokePoint } from '../../core/greekAlphabetCurriculum';

interface ArrowSpec {
  x: number;
  y: number;
  angleDeg: number;
}

function strokeToSvgPath(points: StrokePoint[]): string {
  if (points.length === 0) return '';
  return points
    .map((pt, idx) => `${idx === 0 ? 'M' : 'L'} ${(pt.x * 100).toFixed(2)} ${(pt.y * 100).toFixed(2)}`)
    .join(' ');
}

function getStrokeDirectionArrow(points: StrokePoint[]): ArrowSpec | null {
  if (points.length < 2) return null;

  // Compute cumulative arc length to place directional arrow ~48% along the stroke
  const cumLen: number[] = [0];
  for (let i = 1; i < points.length; i++) {
    const dx = points[i].x - points[i - 1].x;
    const dy = points[i].y - points[i - 1].y;
    cumLen.push(cumLen[i - 1] + Math.hypot(dx, dy));
  }
  const total = cumLen[cumLen.length - 1];
  if (total < 0.05) return null;

  const target = total * 0.48;
  let seg = 0;
  while (seg < cumLen.length - 2 && cumLen[seg + 1] < target) {
    seg++;
  }
  const segLen = cumLen[seg + 1] - cumLen[seg];
  const t = segLen > 1e-5 ? (target - cumLen[seg]) / segLen : 0.5;
  const p0 = points[seg];
  const p1 = points[seg + 1];
  const x = (p0.x + (p1.x - p0.x) * t) * 100;
  const y = (p0.y + (p1.y - p0.y) * t) * 100;
  const angleDeg = (Math.atan2(p1.y - p0.y, p1.x - p0.x) * 180) / Math.PI;

  return { x, y, angleDeg };
}

interface LetterCanvasGuideSvgProps {
  mode: 'guided' | 'freehand';
  guideStrokes: StrokePoint[][];
}

export function LetterCanvasGuideSvg({ mode, guideStrokes }: LetterCanvasGuideSvgProps) {
  return (
    <svg
      viewBox="0 0 100 100"
      className="pointer-events-none absolute inset-0 h-full w-full select-none"
      aria-hidden="true"
    >
      {/* Top line, dashed midline, baseline */}
      <line
        x1="6"
        y1="16"
        x2="94"
        y2="16"
        stroke="#93C5FD"
        strokeWidth="0.65"
        strokeOpacity={mode === 'guided' ? 0.85 : 0.55}
      />
      <line
        x1="6"
        y1="50"
        x2="94"
        y2="50"
        stroke="#93C5FD"
        strokeWidth="0.65"
        strokeDasharray="2.4 2.4"
        strokeOpacity={mode === 'guided' ? 0.9 : 0.55}
      />
      <line
        x1="6"
        y1="84"
        x2="94"
        y2="84"
        stroke="#3B82F6"
        strokeWidth="0.85"
        strokeOpacity={mode === 'guided' ? 0.85 : 0.5}
      />

      {/* Guided mode: dashed Aegean guide paths, directional arrows & numbered golden starting dots */}
      {mode === 'guided'
        ? guideStrokes.map((stroke, idx) => {
            const pathD = strokeToSvgPath(stroke);
            const start = stroke[0];
            const arrow = getStrokeDirectionArrow(stroke);
            return (
              <g key={`guide-${idx}`}>
                {/* Soft wide halo track */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#DBEAFE"
                  strokeWidth="9.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Clear dashed Aegean-blue center guide */}
                <path
                  d={pathD}
                  fill="none"
                  stroke="#1D74D2"
                  strokeWidth="1.9"
                  strokeDasharray="3.2 2.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                {/* Directional chevron arrow */}
                {arrow ? (
                  <g
                    transform={`translate(${arrow.x.toFixed(2)}, ${arrow.y.toFixed(2)}) rotate(${arrow.angleDeg.toFixed(1)})`}
                  >
                    <path
                      d="M -2.2 -2.1 L 2.2 0 L -2.2 2.1"
                      fill="none"
                      stroke="#0B4F9C"
                      strokeWidth="1.35"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </g>
                ) : null}
                {/* Numbered golden start circle */}
                {start ? (
                  <g>
                    <circle
                      cx={start.x * 100}
                      cy={start.y * 100}
                      r="4.3"
                      fill="#FBBF24"
                      stroke="#B45309"
                      strokeWidth="0.9"
                    />
                    <text
                      x={start.x * 100}
                      y={start.y * 100 + 0.4}
                      textAnchor="middle"
                      dominantBaseline="central"
                      fontSize="4.6"
                      fontWeight="900"
                      fill="#0B2545"
                    >
                      {idx + 1}
                    </text>
                  </g>
                ) : null}
              </g>
            );
          })
        : null}
    </svg>
  );
}
