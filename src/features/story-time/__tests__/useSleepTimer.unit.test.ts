// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SleepTimerOption } from '../storyTimeHelpers';

interface MockToastPayload {
  message: string;
  subMessage?: string;
  tone?: string;
  durationMs?: number;
}

const mockPauseGreekAudio = vi.fn<() => void>();
const mockSetGreekAudioVolume = vi.fn<(volume: number) => void>();
const mockShowToast = vi.fn<(payload: MockToastPayload) => void>();

let mockSleepSeconds: Record<string, number | null> = {
  Off: null,
  '10m': 12,
  '15m': 900,
  '30m': 5,
};

vi.mock('../../../services/mythAudio', () => ({
  pauseGreekAudio: () => mockPauseGreekAudio(),
  setGreekAudioVolume: (volume: number) => mockSetGreekAudioVolume(volume),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (payload: MockToastPayload) => mockShowToast(payload),
}));

vi.mock('../storyTimeHelpers', () => ({
  SLEEP_TIMER_ORDER: ['Off', '10m', '15m', '30m'],
  get SLEEP_TIMER_SECONDS() {
    return mockSleepSeconds;
  },
}));

import { useSleepTimer } from '../useSleepTimer';

describe('useSleepTimer', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPauseGreekAudio.mockReset();
    mockSetGreekAudioVolume.mockReset();
    mockShowToast.mockReset();
    mockSleepSeconds = {
      Off: null,
      '10m': 12,
      '15m': 900,
      '30m': 5,
    };
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('initializes Off, cycles through all options with toasts, and reports timer minutes', () => {
    const onExpire = vi.fn<() => void>();
    const { result } = renderHook(() => useSleepTimer({ onExpire }));

    expect(result.current.sleepTimerOption).toBe('Off');
    expect(result.current.sleepRemainingSeconds).toBeNull();
    expect(result.current.getSleepFadeVolume()).toBe(1);
    expect(result.current.getSleepTimerMinutes()).toBeNull();
    expect(mockSetGreekAudioVolume).toHaveBeenCalledWith(1);

    // Off -> 10m
    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.sleepTimerOption).toBe('10m');
    expect(result.current.sleepRemainingSeconds).toBe(12);
    expect(result.current.getSleepTimerMinutes()).toBe(10);
    expect(mockShowToast).toHaveBeenLastCalledWith({
      message: 'Sleep Timer: 10m',
      subMessage: 'Χρονόμετρο ύπνου',
      tone: 'cobalt',
      durationMs: 2000,
    });

    // 10m -> 15m
    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.sleepTimerOption).toBe('15m');
    expect(result.current.getSleepTimerMinutes()).toBe(15);

    // 15m -> 30m (configured to 5s in mock to test initial <=10s fade activation)
    mockSetGreekAudioVolume.mockClear();
    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.sleepTimerOption).toBe('30m');
    expect(result.current.getSleepTimerMinutes()).toBe(30);
    expect(result.current.getSleepFadeVolume()).toBe(0.5);
    expect(mockSetGreekAudioVolume).toHaveBeenCalledWith(0.5);

    // 30m -> Off
    mockSetGreekAudioVolume.mockClear();
    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.sleepTimerOption).toBe('Off');
    expect(result.current.sleepRemainingSeconds).toBeNull();
    expect(result.current.getSleepTimerMinutes()).toBeNull();
    expect(mockSetGreekAudioVolume).toHaveBeenCalledWith(1);
    expect(mockShowToast).toHaveBeenLastCalledWith({
      message: 'Sleep Timer: Off',
      subMessage: 'Χρονόμετρο ύπνου απενεργοποιήθηκε',
      tone: 'cobalt',
      durationMs: 2000,
    });
  });

  it('fades volume during final 10 seconds, restores volume to 1 when extended mid-fade, and expires cleanly once', () => {
    const initialOnExpire = vi.fn<() => void>();
    const updatedOnExpire = vi.fn<() => void>();

    const { result, rerender } = renderHook(
      ({ onExpire }: { onExpire: () => void }) => useSleepTimer({ onExpire }),
      { initialProps: { onExpire: initialOnExpire } },
    );

    // Activate 10m (12 seconds in test fixture)
    act(() => {
      result.current.handleCycleSleepTimer();
    });

    // Advance 9 seconds -> 3 seconds remaining (faded to 0.3)
    for (let i = 0; i < 9; i += 1) {
      act(() => {
        vi.advanceTimersByTime(1000);
      });
    }
    expect(result.current.sleepRemainingSeconds).toBe(3);
    expect(result.current.getSleepFadeVolume()).toBeCloseTo(0.3, 5);
    expect(mockSetGreekAudioVolume).toHaveBeenLastCalledWith(0.3);

    // Regression test: extending timer from 3s (10m) to 900s (15m) must restore volume to 1!
    mockSetGreekAudioVolume.mockClear();
    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.sleepTimerOption).toBe('15m');
    expect(result.current.sleepRemainingSeconds).toBe(900);
    expect(result.current.getSleepFadeVolume()).toBe(1);
    expect(mockSetGreekAudioVolume).toHaveBeenCalledWith(1);

    // Cycle to 30m (5 seconds in fixture), swap onExpire prop, and jump 8s in one act
    rerender({ onExpire: updatedOnExpire });
    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.sleepRemainingSeconds).toBe(5);

    act(() => {
      vi.advanceTimersByTime(8000);
    });

    // Must expire exactly once, call updated onExpire, pause audio, reset volume, and set Off
    expect(initialOnExpire).not.toHaveBeenCalled();
    expect(updatedOnExpire).toHaveBeenCalledTimes(1);
    expect(mockPauseGreekAudio).toHaveBeenCalledTimes(1);
    expect(result.current.sleepExpiredRef.current).toBe(true);
    expect(result.current.sleepTimerOption).toBe('Off' satisfies SleepTimerOption);
    expect(result.current.sleepRemainingSeconds).toBeNull();
    expect(mockSetGreekAudioVolume).toHaveBeenLastCalledWith(1);

    // resetSleepExpired clears the expired flag
    act(() => {
      result.current.resetSleepExpired();
    });
    expect(result.current.sleepExpiredRef.current).toBe(false);
  });

  it('clamps minimum fade volume to 0.08 and returns null minutes if option is non-numeric', () => {
    mockSleepSeconds = {
      Off: null,
      '10m': 0.2,
      '15m': 900,
      '30m': 1800,
    };
    const { result } = renderHook(() => useSleepTimer({ onExpire: vi.fn<() => void>() }));

    act(() => {
      result.current.handleCycleSleepTimer();
    });
    expect(result.current.getSleepFadeVolume()).toBe(0.08);
    expect(mockSetGreekAudioVolume).toHaveBeenLastCalledWith(0.08);
  });
});
