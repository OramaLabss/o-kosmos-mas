import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import { Check, RotateCcw, Sparkles, Star } from 'lucide-react';
import { MythButton } from '../../components/ui/MythPrimitives';
import {
  getTracingSpecForRep,
  type GreekLetterCurriculum,
  type StrokePoint,
} from '../../core/greekAlphabetCurriculum';
import {
  evaluateFreehandLetter,
  evaluateGuidedTrace,
  type StrokeEvaluationResult,
} from '../../core/letterStrokeAnalyzer';
import { playTactileSfx } from '../../services/mythAudio';
import { LetterCanvasGuideSvg } from './LetterCanvasGuideSvg';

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

function LetterDrawingCanvasInner({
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
  const activeTracing = getTracingSpecForRep(
    letter,
    Math.min(completedReps, Math.max(0, requiredReps - 1)),
  );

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
    if (typeof ResizeObserver === 'undefined') return;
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
    if (!Number.isFinite(e.clientX) || !Number.isFinite(e.clientY)) return null;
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
        ? evaluateGuidedTrace(drawn, activeTracing.strokes)
        : evaluateFreehandLetter(drawn, activeTracing.strokes);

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
        clearTimerRef.current = null;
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
      <div
        className="flex items-center gap-2"
        aria-label={`Completed ${completedReps} of ${requiredReps} repetitions`}
      >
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
        {!isDone ? (
          <span
            data-testid="active-tracing-form"
            className="ml-1 rounded-full border border-aegean-border bg-aegean-mist px-2.5 py-0.5 text-[11.5px] font-extrabold text-aegean-cobalt"
          >
            {activeTracing.labelEl} • {activeTracing.labelEn}
          </span>
        ) : null}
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
        <LetterCanvasGuideSvg mode={mode} guideStrokes={activeTracing.strokes} />

        {/* Interactive HTML5 drawing canvas */}
        <canvas
          ref={canvasRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishActiveStroke}
          onPointerCancel={finishActiveStroke}
          className="relative z-10 h-full w-full cursor-crosshair touch-none select-none"
          aria-label={`Draw Greek letter ${activeTracing.glyph} (${mode === 'guided' ? 'guided' : 'freehand'})`}
        />

        {/* Subtle empty hint when in freehand mode */}
        {mode === 'freehand' && !hasInk && !celebrating && !isDone ? (
          <div className="pointer-events-none absolute inset-x-0 bottom-2.5 z-0 text-center">
            <span className="rounded-full bg-aegean-mist/85 px-2.5 py-0.5 text-[11.5px] font-extrabold text-aegean-navy-muted">
              Γράψε το {activeTracing.glyph} εδώ • Draw {activeTracing.glyph} here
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

export function LetterDrawingCanvas(props: LetterDrawingCanvasProps) {
  return <LetterDrawingCanvasInner key={`${props.letter.id}-${props.mode}`} {...props} />;
}
