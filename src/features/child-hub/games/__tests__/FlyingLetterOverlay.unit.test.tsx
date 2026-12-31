// @vitest-environment jsdom
import { act, cleanup, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  FlyingLetterOverlay,
  LETTER_FLIGHT_DURATION_MS,
  useFlyingLetters,
  type FlyingLetter,
} from '../FlyingLetterOverlay';

function makeEl(rect: Partial<DOMRect>): HTMLElement {
  const el = document.createElement('div');
  el.getBoundingClientRect = () => ({
    x: rect.left ?? 0,
    y: rect.top ?? 0,
    left: rect.left ?? 0,
    top: rect.top ?? 0,
    width: rect.width ?? 0,
    height: rect.height ?? 0,
    right: (rect.left ?? 0) + (rect.width ?? 0),
    bottom: (rect.top ?? 0) + (rect.height ?? 0),
    toJSON: () => ({}),
  });
  return el;
}

describe('useFlyingLetters', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('launches a measured flight across two RAF frames, tracks active sets, and calls onLand after 1s', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const onLand = vi.fn<() => void>();
    const { result } = renderHook(() => useFlyingLetters());

    act(() => {
      result.current.startLetterFlight({
        tile: { tileId: 't1', letter: 'Α' },
        targetSlotIdx: 2,
        variantClass: 'myth-btn-gold',
        sourceEl: makeEl({ left: 10, top: 200, width: 50, height: 50 }),
        targetEl: makeEl({ left: 120, top: 60, width: 60, height: 60 }),
        onLand,
      });
    });

    expect(result.current.flyingLetters).toHaveLength(1);
    expect(result.current.flyingLetters[0]?.launched).toBe(false);
    expect(result.current.inFlightTileIds.has('t1')).toBe(true);
    expect(result.current.inFlightSlotIndices.has(2)).toBe(true);

    // Flush first RAF (queues second RAF)
    act(() => {
      rafCallbacks[0]?.(16);
    });
    expect(result.current.flyingLetters[0]?.launched).toBe(false);

    // Flush second RAF (marks flight launched)
    act(() => {
      rafCallbacks[1]?.(32);
    });
    expect(result.current.flyingLetters[0]?.launched).toBe(true);

    act(() => {
      vi.advanceTimersByTime(LETTER_FLIGHT_DURATION_MS - 1);
    });
    expect(onLand).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onLand).toHaveBeenCalledTimes(1);
    expect(result.current.flyingLetters).toHaveLength(0);
    expect(result.current.inFlightTileIds.size).toBe(0);
    expect(result.current.inFlightSlotIndices.size).toBe(0);
  });

  it('uses immediate launched fallback geometry when elements are missing or zero-sized', () => {
    const onLand = vi.fn<() => void>();
    const { result } = renderHook(() => useFlyingLetters());

    act(() => {
      result.current.startLetterFlight({
        tile: { tileId: 't2', letter: 'Ω' },
        targetSlotIdx: 0,
        variantClass: 'myth-btn-cobalt',
        sourceEl: null,
        targetEl: undefined,
        onLand,
      });
    });

    expect(result.current.flyingLetters[0]).toMatchObject({
      fromX: 0,
      fromY: 0,
      fromW: 48,
      fromH: 48,
      toW: 48,
      toH: 48,
      launched: true,
    });

    // Also verify zero-sized source with zero-sized target falls back cleanly
    act(() => {
      result.current.startLetterFlight({
        tile: { tileId: 't2b', letter: 'Ζ' },
        targetSlotIdx: 1,
        variantClass: 'myth-btn-gold',
        sourceEl: makeEl({ left: 0, top: 0, width: 0, height: 0 }),
        targetEl: makeEl({ left: 0, top: 0, width: 0, height: 0 }),
        onLand,
      });
    });
    expect(result.current.flyingLetters[1]?.launched).toBe(true);

    act(() => {
      vi.advanceTimersByTime(LETTER_FLIGHT_DURATION_MS);
    });
    expect(onLand).toHaveBeenCalledTimes(2);
  });

  it('updates only the matching flight when multiple measured flights run concurrently', () => {
    const rafCallbacks: FrameRequestCallback[] = [];
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      rafCallbacks.push(cb);
      return rafCallbacks.length;
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});

    const { result } = renderHook(() => useFlyingLetters());
    act(() => {
      result.current.startLetterFlight({
        tile: { tileId: 'm1', letter: 'Κ' },
        targetSlotIdx: 0,
        variantClass: 'myth-btn-gold',
        sourceEl: makeEl({ left: 0, top: 0, width: 40, height: 40 }),
        targetEl: makeEl({ left: 50, top: 0, width: 40, height: 40 }),
        onLand: vi.fn<() => void>(),
      });
      result.current.startLetterFlight({
        tile: { tileId: 'm2', letter: 'Λ' },
        targetSlotIdx: 1,
        variantClass: 'myth-btn-cobalt',
        sourceEl: makeEl({ left: 10, top: 0, width: 40, height: 40 }),
        targetEl: makeEl({ left: 90, top: 0, width: 40, height: 40 }),
        onLand: vi.fn<() => void>(),
      });
    });

    // Launch only the first flight across both RAFs
    act(() => {
      rafCallbacks[0]?.(16);
    });
    act(() => {
      rafCallbacks[2]?.(32);
    });
    expect(result.current.flyingLetters[0]?.launched).toBe(true);
    expect(result.current.flyingLetters[1]?.launched).toBe(false);
  });

  it('cancels all pending timers and RAFs when clearInFlightAnimations is called or on unmount', () => {
    const cancelRafSpy = vi.spyOn(window, 'cancelAnimationFrame').mockImplementation(() => {});
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation(() => 77);
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');
    const onLand = vi.fn<() => void>();

    const { result, unmount } = renderHook(() => useFlyingLetters());

    act(() => {
      result.current.startLetterFlight({
        tile: { tileId: 't3', letter: 'Β' },
        targetSlotIdx: 1,
        variantClass: 'myth-btn-white',
        sourceEl: makeEl({ left: 0, top: 0, width: 40, height: 40 }),
        targetEl: makeEl({ left: 80, top: 0, width: 40, height: 40 }),
        onLand,
      });
    });

    act(() => {
      result.current.clearInFlightAnimations();
    });
    expect(result.current.flyingLetters).toHaveLength(0);
    expect(cancelRafSpy).toHaveBeenCalledWith(77);
    expect(clearTimeoutSpy).toHaveBeenCalled();

    // Unmount cleanup also clears timers
    act(() => {
      result.current.startLetterFlight({
        tile: { tileId: 't4', letter: 'Γ' },
        targetSlotIdx: 2,
        variantClass: 'myth-btn-white',
        sourceEl: makeEl({ left: 0, top: 0, width: 40, height: 40 }),
        targetEl: makeEl({ left: 80, top: 0, width: 40, height: 40 }),
        onLand,
      });
    });
    unmount();

    act(() => {
      vi.advanceTimersByTime(LETTER_FLIGHT_DURATION_MS * 2);
    });
    expect(onLand).not.toHaveBeenCalled();
  });
});

describe('FlyingLetterOverlay', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders unlaunched and launched flying letter tiles with expected transforms and sizes', () => {
    const flights: FlyingLetter[] = [
      {
        id: 'f1',
        tile: { tileId: 't1', letter: 'Δ' },
        targetSlotIdx: 0,
        variantClass: 'myth-btn-gold',
        fromX: 10,
        fromY: 20,
        fromW: 40,
        fromH: 44,
        toX: 110,
        toY: 60,
        toW: 56,
        toH: 58,
        launched: false,
      },
      {
        id: 'f2',
        tile: { tileId: 't2', letter: 'Ε' },
        targetSlotIdx: 1,
        variantClass: 'myth-btn-cobalt',
        fromX: 10,
        fromY: 20,
        fromW: 40,
        fromH: 44,
        toX: 110,
        toY: 60,
        toW: 56,
        toH: 58,
        launched: true,
      },
    ];

    render(<FlyingLetterOverlay flyingLetters={flights} />);
    const tiles = screen.getAllByTestId('flying-letter-tile');
    expect(tiles).toHaveLength(2);

    expect(tiles[0]?.textContent).toBe('Δ');
    expect(tiles[0]?.style.width).toBe('40px');
    expect(tiles[0]?.style.transform).toBe('translate3d(0px, 0px, 0px) scale(1.08)');

    expect(tiles[1]?.textContent).toBe('Ε');
    expect(tiles[1]?.style.width).toBe('56px');
    expect(tiles[1]?.style.transform).toBe('translate3d(100px, 40px, 0px) scale(1)');
  });
});
