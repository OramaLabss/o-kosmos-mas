// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useAutoAdvanceCountdown } from '../useAutoAdvanceCountdown';

describe('useAutoAdvanceCountdown', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('returns null and never invokes onAdvance while inactive', () => {
    const onAdvance = vi.fn<() => void>();
    const { result } = renderHook(() => useAutoAdvanceCountdown(false, onAdvance, 5));

    expect(result.current).toBeNull();
    act(() => {
      vi.advanceTimersByTime(10_000);
    });
    expect(result.current).toBeNull();
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it('counts down integer seconds and invokes onAdvance once at zero', () => {
    const onAdvance = vi.fn<() => void>();
    const { result } = renderHook(() => useAutoAdvanceCountdown(true, onAdvance, 3));

    expect(result.current).toBe(3);

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(2);
    expect(onAdvance).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(1);
    expect(onAdvance).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(result.current).toBe(0);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onAdvance).toHaveBeenCalledTimes(1);

    // Does not fire again after reaching zero
    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('uses default duration of 5 seconds when omitted', () => {
    const onAdvance = vi.fn<() => void>();
    const { result } = renderHook(() => useAutoAdvanceCountdown(true, onAdvance));

    expect(result.current).toBe(5);
    act(() => {
      vi.advanceTimersByTime(4999);
    });
    expect(onAdvance).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toBe(0);
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('resets elapsed time when toggled from active to inactive and back to active', () => {
    const onAdvance = vi.fn<() => void>();
    const { result, rerender } = renderHook(
      ({ active }: { active: boolean }) => useAutoAdvanceCountdown(active, onAdvance, 4),
      { initialProps: { active: true } },
    );

    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current).toBe(2);

    rerender({ active: false });
    expect(result.current).toBeNull();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onAdvance).not.toHaveBeenCalled();

    rerender({ active: true });
    expect(result.current).toBe(4);

    act(() => {
      vi.advanceTimersByTime(4001);
    });
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('calls the latest onAdvance callback reference without restarting countdown', () => {
    const firstCallback = vi.fn<() => void>();
    const secondCallback = vi.fn<() => void>();
    const { rerender } = renderHook(
      ({ cb }: { cb: () => void }) => useAutoAdvanceCountdown(true, cb, 2),
      { initialProps: { cb: firstCallback } },
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    rerender({ cb: secondCallback });

    act(() => {
      vi.advanceTimersByTime(1001);
    });
    expect(firstCallback).not.toHaveBeenCalled();
    expect(secondCallback).toHaveBeenCalledTimes(1);
  });

  it('cancels pending interval when unmounted mid-countdown', () => {
    const onAdvance = vi.fn<() => void>();
    const { unmount } = renderHook(() => useAutoAdvanceCountdown(true, onAdvance, 3));

    act(() => {
      vi.advanceTimersByTime(1500);
    });
    unmount();

    act(() => {
      vi.advanceTimersByTime(5000);
    });
    expect(onAdvance).not.toHaveBeenCalled();
  });

  it('clears queued advance timeout if deactivated before timeout callback runs', () => {
    const onAdvance = vi.fn<() => void>();
    const queuedCallbacks: Array<() => void> = [];
    const origSetTimeout = window.setTimeout;
    vi.spyOn(window, 'setTimeout').mockImplementation(((cb: TimerHandler) => {
      if (typeof cb === 'function') queuedCallbacks.push(cb as () => void);
      return 999 as unknown as ReturnType<typeof setTimeout>;
    }) as typeof setTimeout);
    const clearTimeoutSpy = vi.spyOn(window, 'clearTimeout');

    const { rerender } = renderHook(
      ({ active }: { active: boolean }) => useAutoAdvanceCountdown(active, onAdvance, 1),
      { initialProps: { active: true } },
    );

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(queuedCallbacks).toHaveLength(1);
    expect(onAdvance).not.toHaveBeenCalled();

    rerender({ active: false });
    expect(clearTimeoutSpy).toHaveBeenCalledWith(999);
    expect(onAdvance).not.toHaveBeenCalled();

    window.setTimeout = origSetTimeout;
  });

  it('clamps displayed seconds at 0 when durationSeconds is 0 or negative', () => {
    const onAdvance = vi.fn<() => void>();
    const { result } = renderHook(() => useAutoAdvanceCountdown(true, onAdvance, 0));

    expect(result.current).toBe(0);
    act(() => {
      vi.advanceTimersByTime(1001);
    });
    expect(result.current).toBe(0);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });
});
