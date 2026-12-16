import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, RotateCcw, Sparkles, Star } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import type { GreekLetterCurriculum, StrokePoint } from '../../core/greekAlphabetCurriculum';
import {
  evaluateFreehandLetter,
  evaluateGuidedTrace,
  type StrokeEvaluationResult,
} from '../../core/letterStrokeAnalyzer';
import { playTactileSfx } from '../../services/mythAudio';

export interface LetterDrawingCanvasProps {
  letter: GreekLetterCurriculum;
  mode: 'guided' | 'freehand';
  completedReps: number;
  requiredReps: number;
  onRepPassed: (score: number) => void;
  onFeedback?: (msg: {
    passed: boolean;
    feedbackEl: string;
    feedbackEn: string;
    score: number;
  }) => void;
}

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

  // Compute cumulative arc length to place directional arrow ~42% along the stroke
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

export function LetterDrawingCanvas({
  letter,
  mode,
  completedReps,
  requiredReps,
  onRepPassed,
  onFeedback,
}: LetterDrawingCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<StrokePoint[][]>([]);
  const activeStrokeRef = useRef<StrokePoint[] | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const clearTimerRef = useRef<number | null>(null);

  const [hasInk, setHasInk] = useState(false);
  const [canvasSize, setCanvasSize] = useState(280);
  const [celebrating, setCelebrating] = useState(false);
  const [lastResult, setLastResult] = useState<StrokeEvaluationResult | null>(null);

  const isDone = completedReps >= requiredReps;

  const drawAllStrokes = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    const width = canvasSize;
    const height = canvasSize;

    if (canvas.width !== Math.round(width * dpr) || canvas.height !== Math.round(height * dpr)) {
      canvas.width = Math.round(width * dpr);
      canvas.height = Math.round(height * dpr);
    }

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = '#1D5DEC';
    ctx.fillStyle = '#1D5DEC';
    ctx.lineWidth = Math.max(9.5, Math.min(12.5, width * 0.038));

    const allStrokes = activeStrokeRef.current
      ? [...strokesRef.current, activeStrokeRef.current]
      : strokesRef.current;

    for (const stroke of allStrokes) {
      if (stroke.length === 0) continue;
      if (stroke.length === 1) {
        ctx.beginPath();
        ctx.arc(stroke[0].x * width, stroke[0].y * height, ctx.lineWidth / 2, 0, Math.PI * 2);
        ctx.fill();
        continue;
      }
      ctx.beginPath();
      ctx.moveTo(stroke[0].x * width, stroke[0].y * height);
      for (let i = 1; i < stroke.length - 1; i++) {
        const currX = stroke[i].x * width;
        const currY = stroke[i].y * height;
        const nextX = stroke[i + 1].x * width;
        const nextY = stroke[i + 1].y * height;
        const midX = (currX + nextX) / 2;
        const midY = (currY + nextY) / 2;
        ctx.quadraticCurveTo(currX, currY, midX, midY);
      }
      const last = stroke[stroke.length - 1];
      ctx.lineTo(last.x * width, last.y * height);
      ctx.stroke();
    }
  }, [canvasSize]);

  const clearCanvas = useCallback(() => {
    if (clearTimerRef.current !== null) {
      window.clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    strokesRef.current = [];
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    setHasInk(false);
    setLastResult(null);
    setCelebrating(false);
    drawAllStrokes();
  }, [drawAllStrokes]);

  // Reset when letter or mode changes
  useEffect(() => {
    clearCanvas();
  }, [letter.id, mode, clearCanvas]);

  // Cleanup timer on unmount
  useEffect(() => {
    return () => {
      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  // Keep canvas resolution synced with responsive square container
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const next = Math.max(180, Math.round(rect.width));
      setCanvasSize((prev) => (prev === next ? prev : next));
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    drawAllStrokes();
  }, [drawAllStrokes]);

  const toNormalizedPoint = (e: ReactPointerEvent<HTMLCanvasElement>): StrokePoint | null => {
    const canvas = canvasRef.current;
    if (!canvas) return null;
    const rect = canvas.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (celebrating || isDone) return;
    if (activePointerIdRef.current !== null) return;
    const pt = toNormalizedPoint(e);
    if (!pt) return;

    e.preventDefault();
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events without pointer capture
    }
    activePointerIdRef.current = e.pointerId;
    activeStrokeRef.current = [pt];
    setHasInk(true);
    setLastResult(null);
    drawAllStrokes();
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId || !activeStrokeRef.current) return;
    const pt = toNormalizedPoint(e);
    if (!pt) return;

    e.preventDefault();
    const stroke = activeStrokeRef.current;
    const prev = stroke[stroke.length - 1];
    if (prev && Math.hypot(pt.x - prev.x, pt.y - prev.y) < 0.008) {
      return;
    }
    stroke.push(pt);
    drawAllStrokes();
  };

  const finishActiveStroke = (e: ReactPointerEvent<HTMLCanvasElement>) => {
    if (activePointerIdRef.current !== e.pointerId) return;
    if (activeStrokeRef.current && activeStrokeRef.current.length > 0) {
      strokesRef.current = [...strokesRef.current, activeStrokeRef.current];
    }
    activeStrokeRef.current = null;
    activePointerIdRef.current = null;
    drawAllStrokes();
  };

  const handleCheck = () => {
    if (celebrating || isDone) return;
    const drawn = strokesRef.current;
    const result =
      mode === 'guided'
        ? evaluateGuidedTrace(drawn, letter.guideStrokes)
        : evaluateFreehandLetter(drawn, letter.guideStrokes);

    setLastResult(result);
    onFeedback?.({
      passed: result.passed,
      feedbackEl: result.feedbackEl,
      feedbackEn: result.feedbackEn,
      score: result.score,
    });

    if (result.passed) {
      playTactileSfx('sparkle');
      setCelebrating(true);
      onRepPassed(result.score);

      if (clearTimerRef.current !== null) {
        window.clearTimeout(clearTimerRef.current);
      }
      clearTimerRef.current = window.setTimeout(() => {
        strokesRef.current = [];
        activeStrokeRef.current = null;
        activePointerIdRef.current = null;
        setHasInk(false);
        setCelebrating(false);
        drawAllStrokes();
      }, 900);
    } else {
      playTactileSfx('pop');
    }
  };

  return (
    <div className="flex w-full flex-col items-center gap-2.5">
      {/* Compact repetition progress stars */}
      <div className="flex items-center gap-2" aria-label={`Completed ${completedReps} of ${requiredReps} repetitions`}>
        {Array.from({ length: requiredReps }).map((_, idx) => {
          const filled = idx < completedReps;
          return (
            <div
              key={idx}
              className={`flex h-7 w-7 items-center justify-center rounded-full border-2 transition-transform ${
                filled
                  ? 'scale-105 border-olympus-gold-border bg-olympus-gold text-aegean-navy shadow-sm'
                  : 'border-aegean-border bg-cycladic-white text-aegean-border'
              }`}
            >
              <Star className={`h-4 w-4 ${filled ? 'fill-aegean-navy' : ''}`} />
            </div>
          );
        })}
        <span className="ml-1 text-[13px] font-black text-aegean-navy">
          {Math.min(completedReps, requiredReps)}/{requiredReps}
        </span>
      </div>

      {/* Square handwriting canvas pad */}
      <div
        ref={containerRef}
        className={`relative aspect-square w-[min(340px,44dvh,86vw)] max-w-full overflow-hidden rounded-[24px] border-[3px] bg-[#FFFDF6] shadow-[0_6px_0_#BFD8F6] touch-none select-none transition-colors ${
          celebrating
            ? 'border-emerald-500 ring-4 ring-emerald-300/60'
            : 'border-aegean-border'
        }`}
      >
        {/* Primary-school lined parchment + optional guided strokes SVG overlay */}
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
            ? letter.guideStrokes.map((stroke, idx) => {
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

        {/* Interactive HTML5 drawing canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishActiveStroke}
          onPointerCancel={finishActiveStroke}
          className="relative z-10 h-full w-full cursor-crosshair touch-none select-none"
          aria-label={`Draw Greek letter ${letter.upper} (${mode === 'guided' ? 'guided' : 'freehand'})`}
        />

        {/* Subtle empty hint when in freehand mode */}
        {mode === 'freehand' && !hasInk && !celebrating && !isDone ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-0 text-center">
            <span className="rounded-full bg-aegean-mist/85 px-2.5 py-0.5 text-[11.5px] font-extrabold text-aegean-navy-muted">
              Γράψε το {letter.upper} εδώ • Draw {letter.upper} here
            </span>
          </div>
        ) : null}

        {/* Brief celebratory overlay on pass */}
        {celebrating ? (
          <div className="pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center bg-emerald-500/15 backdrop-blur-[1px]">
            <div className="flex items-center gap-2 rounded-2xl border-2 border-emerald-500 bg-cycladic-white/95 px-4 py-2 shadow-lg">
              <Sparkles className="h-5 w-5 text-olympus-gold-border" />
              <span className="text-[16px] font-black text-emerald-700">
                Μπράβο! ★ {Math.min(completedReps, requiredReps)}/{requiredReps}
              </span>
            </div>
          </div>
        ) : null}
      </div>

      {/* Friendly coaching feedback pill */}
      <div className="min-h-[36px] w-full max-w-[360px] px-1 text-center">
        {lastResult ? (
          <div
            role="status"
            className={`inline-flex flex-col rounded-2xl border-2 px-3.5 py-1.5 text-center leading-tight ${
              lastResult.passed
                ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                : 'border-olympus-gold-border/60 bg-olympus-cream text-aegean-navy'
            }`}
          >
            <span className="text-[13px] font-black">{lastResult.feedbackEl}</span>
            <span className="text-[11.5px] font-bold text-aegean-navy-muted">
              {lastResult.feedbackEn}
            </span>
          </div>
        ) : (
          <p className="text-[12px] font-bold text-aegean-navy-muted">
            {mode === 'guided'
              ? 'Ακολούθησε τα νούμερα 1, 2, 3 • Follow the numbered guides'
              : `Γράψε το ${letter.upper} μόνος σου! • Draw ${letter.upper} from memory!`}
          </p>
        )}
      </div>

      {/* Compact action row directly below canvas */}
      {!isDone ? (
        <div className="flex w-full max-w-[340px] items-center justify-center gap-2.5">
          <MythButton
            variant="white"
            size="sm"
            onClick={clearCanvas}
            disabled={!hasInk || celebrating}
            icon={<RotateCcw className="h-4 w-4" />}
            className="flex-1"
          >
            Καθάρισε • Clear
          </MythButton>
          <MythButton
            variant="olive"
            size="sm"
            onClick={handleCheck}
            disabled={!hasInk || celebrating}
            icon={<Check className="h-4 w-4" />}
            className="flex-1"
          >
            Έλεγχος • Check
          </MythButton>
        </div>
      ) : null}
    </div>
  );
}
