// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { showToast, useToastStore } from '../useToastStore';

describe('useToastStore', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    useToastStore.setState({ toasts: [] });
  });

  afterEach(() => {
    vi.clearAllTimers();
    vi.useRealTimers();
  });

  it('starts with an empty toast queue', () => {
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('adds a toast with default olive tone and auto-dismisses after 3200ms', () => {
    showToast({ message: 'Saved progress!' });

    const toasts = useToastStore.getState().toasts;
    expect(toasts).toHaveLength(1);
    expect(toasts[0]?.message).toBe('Saved progress!');
    expect(toasts[0]?.subMessage).toBeUndefined();
    expect(toasts[0]?.tone).toBe('olive');
    expect(toasts[0]?.id).toMatch(/^toast-/);

    vi.advanceTimersByTime(3199);
    expect(useToastStore.getState().toasts).toHaveLength(1);

    vi.advanceTimersByTime(1);
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('supports custom subMessage, tone, and custom durationMs', () => {
    useToastStore.getState().showToast({
      message: 'Connection lost',
      subMessage: 'Retrying in background',
      tone: 'danger',
      durationMs: 1500,
    });

    const [toast] = useToastStore.getState().toasts;
    expect(toast?.message).toBe('Connection lost');
    expect(toast?.subMessage).toBe('Retrying in background');
    expect(toast?.tone).toBe('danger');

    vi.advanceTimersByTime(1500);
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it('manually dismisses a specific toast by id and ignores unknown ids', () => {
    showToast({ message: 'First toast', tone: 'cobalt', durationMs: 5000 });
    showToast({ message: 'Second toast', tone: 'gold', durationMs: 5000 });

    const initial = useToastStore.getState().toasts;
    expect(initial).toHaveLength(2);

    useToastStore.getState().dismissToast('toast-does-not-exist');
    expect(useToastStore.getState().toasts).toHaveLength(2);

    useToastStore.getState().dismissToast(initial[0]!.id);
    const remaining = useToastStore.getState().toasts;
    expect(remaining).toHaveLength(1);
    expect(remaining[0]?.message).toBe('Second toast');
  });

  it('caps rapid toast bursts to the 3 most recent items while preserving independent timers', () => {
    showToast({ message: 'Toast 1', durationMs: 1000 });
    showToast({ message: 'Toast 2', durationMs: 2000 });
    showToast({ message: 'Toast 3', durationMs: 3000 });
    showToast({ message: 'Toast 4', durationMs: 4000 });

    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual([
      'Toast 2',
      'Toast 3',
      'Toast 4',
    ]);

    vi.advanceTimersByTime(2000);
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['Toast 3', 'Toast 4']);

    vi.advanceTimersByTime(1000);
    expect(useToastStore.getState().toasts.map((t) => t.message)).toEqual(['Toast 4']);

    vi.advanceTimersByTime(1000);
    expect(useToastStore.getState().toasts).toEqual([]);
  });

  it.each([0, -500, Number.NaN, Number.POSITIVE_INFINITY])(
    'keeps sticky toast without scheduling auto-dismiss when durationMs is %s',
    (durationMs) => {
      useToastStore.setState({ toasts: [] });
      showToast({ message: 'Persistent notice', durationMs });

      vi.advanceTimersByTime(60_000);
      expect(useToastStore.getState().toasts).toHaveLength(1);
    },
  );

  it('ignores empty, whitespace-only, or malformed toast payloads', () => {
    showToast({ message: '' });
    showToast({ message: '   \n\t  ' });
    showToast(null as never);
    showToast({ message: 42 as never });

    expect(useToastStore.getState().toasts).toEqual([]);
  });
});
