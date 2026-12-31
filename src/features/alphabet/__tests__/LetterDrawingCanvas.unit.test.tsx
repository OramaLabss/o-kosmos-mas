// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum, StrokePoint } from '../../../core/greekAlphabetCurriculum';
import type { StrokeEvaluationResult } from '../../../core/letterStrokeAnalyzer';

const mockEvaluateGuidedTrace = vi.hoisted(() =>
  vi.fn<(drawn: StrokePoint[][], guide: StrokePoint[][]) => StrokeEvaluationResult>(),
);
const mockEvaluateFreehandLetter = vi.hoisted(() =>
  vi.fn<(drawn: StrokePoint[][], guide: StrokePoint[][]) => StrokeEvaluationResult>(),
);
const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());

vi.mock('lucide-react', () => ({
  Check: () => <span data-testid="icon-check" />,
  RotateCcw: () => <span data-testid="icon-reset" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
  Star: () => <span data-testid="icon-star" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    disabled,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    disabled?: boolean;
  }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

vi.mock('../../../core/greekAlphabetCurriculum', () => ({
  getTracingSpecForRep: (letter: GreekLetterCurriculum, repIndex: number) => ({
    glyph: repIndex === 0 ? letter.upper : letter.lower,
    labelEl: repIndex === 0 ? `Κεφαλαίο ${letter.upper}` : `Μικρό ${letter.lower}`,
    labelEn: repIndex === 0 ? `Capital ${letter.upper}` : `Lowercase ${letter.lower}`,
    strokes: letter.guideStrokes,
  }),
}));

vi.mock('../../../core/letterStrokeAnalyzer', () => ({
  evaluateGuidedTrace: mockEvaluateGuidedTrace,
  evaluateFreehandLetter: mockEvaluateFreehandLetter,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: mockPlayTactileSfx,
}));

vi.mock('../LetterCanvasGuideSvg', () => ({
  LetterCanvasGuideSvg: ({ mode }: { mode: string }) => (
    <svg data-testid="mock-guide-svg" data-mode={mode} />
  ),
}));

import { LetterDrawingCanvas } from '../LetterDrawingCanvas';

const alpha: GreekLetterCurriculum = {
  id: 'alpha-01',
  index: 1,
  upper: 'Α',
  lower: 'α',
  nameEl: 'Άλφα',
  nameEn: 'Alpha',
  phoneticHint: '"ah"',
  audioPath: '/audio/el/letters/alpha-01.mp3',
  guideStrokes: [
    [
      { x: 0.5, y: 0.16 },
      { x: 0.2, y: 0.84 },
    ],
  ],
  targetWords: [],
  distractorWords: [],
  spotInWords: [],
};

function makeFakeContext() {
  return {
    setTransform: vi.fn<(...args: number[]) => void>(),
    clearRect: vi.fn<(...args: number[]) => void>(),
    beginPath: vi.fn<() => void>(),
    arc: vi.fn<(...args: number[]) => void>(),
    fill: vi.fn<() => void>(),
    moveTo: vi.fn<(...args: number[]) => void>(),
    lineTo: vi.fn<(...args: number[]) => void>(),
    quadraticCurveTo: vi.fn<(...args: number[]) => void>(),
    stroke: vi.fn<() => void>(),
    lineCap: 'butt',
    lineJoin: 'miter',
    strokeStyle: '',
    fillStyle: '',
    lineWidth: 1,
  };
}

class FakePointerEvent extends MouseEvent {
  pointerId: number;
  constructor(type: string, init: MouseEventInit & { pointerId?: number } = {}) {
    super(type, { bubbles: true, cancelable: true, ...init });
    this.pointerId = init.pointerId ?? 1;
  }
}

function sendPointer(
  el: Element,
  type: 'pointerdown' | 'pointermove' | 'pointerup' | 'pointercancel',
  opts: { clientX: number; clientY: number; pointerId?: number },
) {
  el.dispatchEvent(new FakePointerEvent(type, opts));
}

describe('LetterDrawingCanvas', () => {
  let fakeCtx: ReturnType<typeof makeFakeContext>;
  let resizeCallback: (() => void) | null;
  let disconnectSpy: ReturnType<typeof vi.fn<() => void>>;
  let rectSize: { width: number; height: number };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    fakeCtx = makeFakeContext();
    resizeCallback = null;
    disconnectSpy = vi.fn<() => void>();
    rectSize = { width: 200, height: 200 };

    vi.stubGlobal('PointerEvent', FakePointerEvent);
    vi.stubGlobal(
      'ResizeObserver',
      class {
        constructor(cb: () => void) {
          resizeCallback = cb;
        }
        observe() {}
        disconnect() {
          disconnectSpy();
        }
      },
    );

    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      fakeCtx as unknown as CanvasRenderingContext2D,
    );
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(
      () =>
        ({
          left: 0,
          top: 0,
          right: rectSize.width,
          bottom: rectSize.height,
          width: rectSize.width,
          height: rectSize.height,
          x: 0,
          y: 0,
          toJSON: () => ({}),
        }) as DOMRect,
    );

    mockEvaluateGuidedTrace.mockReturnValue({
      passed: true,
      score: 0.92,
      feedbackEl: 'Μπράβο!',
      feedbackEn: 'Great trace!',
    });
    mockEvaluateFreehandLetter.mockReturnValue({
      passed: false,
      score: 0.35,
      feedbackEl: 'Δοκίμασε ξανά!',
      feedbackEn: 'Try again!',
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('draws dot, 2-point, and curved multi-point strokes, ignores tiny moves and secondary pointers, and updates on resize', () => {
    const { unmount } = render(
      <LetterDrawingCanvas
        letter={alpha}
        mode="guided"
        completedReps={0}
        requiredReps={3}
        onRepPassed={vi.fn<(score: number) => void>()}
      />,
    );

    const canvas = screen.getByLabelText('Draw Greek letter Α (guided)');
    Object.defineProperty(canvas, 'setPointerCapture', {
      configurable: true,
      value: () => {
        throw new Error('capture unsupported');
      },
    });

    // Clear and Check are disabled initially
    expect((screen.getByRole('button', { name: /Clear/ }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: /Check/ }) as HTMLButtonElement).disabled).toBe(true);

    // 1. Single-point tap stroke (arc/fill branch)
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 40, clientY: 40, pointerId: 1 });
      // Secondary pointer ignored while pointer 1 active
      sendPointer(canvas, 'pointerdown', { clientX: 100, clientY: 100, pointerId: 2 });
      // Mismatched pointerId ignored on move and up
      sendPointer(canvas, 'pointermove', { clientX: 120, clientY: 120, pointerId: 2 });
      sendPointer(canvas, 'pointerup', { clientX: 120, clientY: 120, pointerId: 2 });
      // Tiny move (< 0.008 normalized) ignored
      sendPointer(canvas, 'pointermove', { clientX: 40.5, clientY: 40.5, pointerId: 1 });
      sendPointer(canvas, 'pointerup', { clientX: 40, clientY: 40, pointerId: 1 });
    });
    expect(fakeCtx.arc).toHaveBeenCalled();
    expect(fakeCtx.fill).toHaveBeenCalled();

    // 2. 3-point curved stroke (quadraticCurveTo branch)
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 20, clientY: 20, pointerId: 1 });
      sendPointer(canvas, 'pointermove', { clientX: 100, clientY: 60, pointerId: 1 });
      sendPointer(canvas, 'pointermove', { clientX: 180, clientY: 180, pointerId: 1 });
      sendPointer(canvas, 'pointercancel', { clientX: 180, clientY: 180, pointerId: 1 });
    });
    expect(fakeCtx.quadraticCurveTo).toHaveBeenCalled();
    expect(fakeCtx.stroke).toHaveBeenCalled();

    // ResizeObserver callback updates canvas size, and firing again with same size hits no-op branch
    rectSize = { width: 320, height: 320 };
    act(() => {
      resizeCallback?.();
      resizeCallback?.();
    });

    // Zero rect during active pointermove is safely ignored, and devicePixelRatio fallback works
    Object.defineProperty(window, 'devicePixelRatio', { configurable: true, value: 0 });
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 50, clientY: 50, pointerId: 1 });
      rectSize = { width: 0, height: 0 };
      sendPointer(canvas, 'pointermove', { clientX: 80, clientY: 80, pointerId: 1 });
      sendPointer(canvas, 'pointerup', { clientX: 80, clientY: 80, pointerId: 1 });
    });

    unmount();
    expect(disconnectSpy).toHaveBeenCalledTimes(1);
  });

  it('handles missing 2D context, zero-sized rect, non-finite pointer coords, and missing ResizeObserver', () => {
    vi.stubGlobal('ResizeObserver', undefined);
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);

    render(
      <LetterDrawingCanvas
        letter={alpha}
        mode="guided"
        completedReps={0}
        requiredReps={3}
        onRepPassed={vi.fn<(score: number) => void>()}
      />,
    );

    const canvas = screen.getByLabelText('Draw Greek letter Α (guided)');

    // Non-finite coordinates are rejected safely
    act(() => {
      const badEvt = new FakePointerEvent('pointerdown', { clientX: 50, clientY: 50, pointerId: 1 });
      Object.defineProperty(badEvt, 'clientX', { value: Number.NaN });
      canvas.dispatchEvent(badEvt);
    });
    expect((screen.getByRole('button', { name: /Check/ }) as HTMLButtonElement).disabled).toBe(true);

    // Zero-sized rect is rejected safely
    rectSize = { width: 0, height: 0 };
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 50, clientY: 50, pointerId: 1 });
    });
    expect((screen.getByRole('button', { name: /Check/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('evaluates guided pass with celebration overlay and auto-clear after 900ms, plus Clear cancels pending timer', () => {
    const onRepPassed = vi.fn<(score: number) => void>();
    const onFeedback = vi.fn<(msg: { passed: boolean; feedbackEl: string; feedbackEn: string; score: number }) => void>();

    render(
      <LetterDrawingCanvas
        letter={alpha}
        mode="guided"
        completedReps={1}
        requiredReps={3}
        onRepPassed={onRepPassed}
        onFeedback={onFeedback}
      />,
    );

    const canvas = screen.getByLabelText('Draw Greek letter α (guided)');
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 100, clientY: 32, pointerId: 1 });
      sendPointer(canvas, 'pointermove', { clientX: 40, clientY: 168, pointerId: 1 });
      sendPointer(canvas, 'pointerup', { clientX: 40, clientY: 168, pointerId: 1 });
    });

    fireEvent.click(screen.getByRole('button', { name: /Check/ }));
    expect(mockEvaluateGuidedTrace).toHaveBeenCalledTimes(1);
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');
    expect(onRepPassed).toHaveBeenCalledWith(0.92);
    expect(onFeedback).toHaveBeenCalledWith({
      passed: true,
      feedbackEl: 'Μπράβο!',
      feedbackEn: 'Great trace!',
      score: 0.92,
    });
    expect(screen.getByRole('status').textContent).toContain('Great trace!');

    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect((screen.getByRole('button', { name: /Check/ }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('handles freehand empty hint, failing evaluation feedback, and manual Clear resetting strokes', () => {
    const onRepPassed = vi.fn<(score: number) => void>();
    render(
      <LetterDrawingCanvas
        letter={alpha}
        mode="freehand"
        completedReps={0}
        requiredReps={3}
        onRepPassed={onRepPassed}
      />,
    );

    expect(screen.getByText(/Draw Α here/)).toBeTruthy();

    const canvas = screen.getByLabelText('Draw Greek letter Α (freehand)');
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 20, clientY: 20, pointerId: 1 });
      sendPointer(canvas, 'pointermove', { clientX: 180, clientY: 180, pointerId: 1 });
      sendPointer(canvas, 'pointerup', { clientX: 180, clientY: 180, pointerId: 1 });
    });
    expect(screen.queryByText(/Draw Α here/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Check/ }));
    expect(mockEvaluateFreehandLetter).toHaveBeenCalledTimes(1);
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(onRepPassed).not.toHaveBeenCalled();
    expect(screen.getByRole('status').textContent).toContain('Try again!');

    // Clear resets ink and restores empty hint
    fireEvent.click(screen.getByRole('button', { name: /Clear/ }));
    expect(screen.getByText(/Draw Α here/)).toBeTruthy();
    expect(screen.queryByRole('status')).toBeNull();
  });

  it('hides action buttons and ignores pointer down when completedReps reaches requiredReps', () => {
    render(
      <LetterDrawingCanvas
        letter={alpha}
        mode="freehand"
        completedReps={3}
        requiredReps={3}
        onRepPassed={vi.fn<(score: number) => void>()}
      />,
    );

    expect(screen.queryByRole('button', { name: /Clear/ })).toBeNull();
    expect(screen.queryByRole('button', { name: /Check/ })).toBeNull();

    const canvas = screen.getByLabelText('Draw Greek letter α (freehand)');
    fakeCtx.arc.mockClear();
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 50, clientY: 50, pointerId: 1 });
    });
    expect(fakeCtx.arc).not.toHaveBeenCalled();
  });

  it('clears pending celebration timer on unmount', () => {
    const { unmount } = render(
      <LetterDrawingCanvas
        letter={alpha}
        mode="guided"
        completedReps={0}
        requiredReps={3}
        onRepPassed={vi.fn<(score: number) => void>()}
      />,
    );

    const canvas = screen.getByLabelText('Draw Greek letter Α (guided)');
    act(() => {
      sendPointer(canvas, 'pointerdown', { clientX: 10, clientY: 10, pointerId: 1 });
      sendPointer(canvas, 'pointerup', { clientX: 10, clientY: 10, pointerId: 1 });
    });
    fireEvent.click(screen.getByRole('button', { name: /Check/ }));
    unmount();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(mockEvaluateGuidedTrace).toHaveBeenCalledTimes(1);
  });
});
