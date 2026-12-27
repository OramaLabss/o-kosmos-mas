// @vitest-environment jsdom
import { act, cleanup, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { AesopFable, StoryImageHotspot } from '../../../core/types';

vi.mock('../storyTimeHelpers', () => ({
  WORD_CALLOUT_DURATION_MS: 4500,
}));

import { useWordCallout } from '../useWordCallout';

const ACTIVE_HOTSPOTS: StoryImageHotspot[] = [
  { id: 'hs-active-lion', wordId: 'word_liontari', xPct: 33, yPct: 44 },
];

const FABLE_WITH_HOTSPOTS: AesopFable = {
  id: 'lion-and-mouse',
  title: 'The Lion & the Mouse',
  titleEl: 'Το Λιοντάρι και το Ποντίκι',
  imageSrc: '/lion.webp',
  durationLabel: '10m',
  durationSeconds: 600,
  sceneCaption: 'Scene',
  sceneCaptionEl: 'Σκηνή',
  moral: 'Moral',
  moralEl: 'Δίδαγμα',
  paletteAccent: '#60A5FA',
  promptQuestion: 'Q?',
  promptQuestionEl: 'Ε;',
  introAudioId: 'story_lion_intro',
  moralAudioId: 'story_lion_moral',
  featuredWordIds: ['word_liontari'],
  hotspots: [{ id: 'hs-fable-elia', wordId: 'word_elia', xPct: 19, yPct: 32 }],
  choices: [],
  startNodeKey: 'intro',
  nodes: {},
};

const FABLE_WITHOUT_HOTSPOTS: AesopFable = {
  ...FABLE_WITH_HOTSPOTS,
  id: 'bare-fable',
  hotspots: undefined,
};

describe('useWordCallout', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('marks words discovered without duplicating already-discovered words', () => {
    const { result } = renderHook(() => useWordCallout(ACTIVE_HOTSPOTS));

    expect(result.current.discoveredWordsByFable).toEqual({});

    act(() => {
      result.current.markWordDiscovered('lion-and-mouse', 'word_liontari' as GreekAudioId);
    });
    const afterFirst = result.current.discoveredWordsByFable;
    expect(afterFirst).toEqual({ 'lion-and-mouse': ['word_liontari'] });

    // Duplicate wordId preserves exact state reference
    act(() => {
      result.current.markWordDiscovered('lion-and-mouse', 'word_liontari' as GreekAudioId);
    });
    expect(result.current.discoveredWordsByFable).toBe(afterFirst);

    // Second distinct word appends cleanly
    act(() => {
      result.current.markWordDiscovered('lion-and-mouse', 'word_elia' as GreekAudioId);
    });
    expect(result.current.discoveredWordsByFable).toEqual({
      'lion-and-mouse': ['word_liontari', 'word_elia'],
    });
  });

  it('resolves callout coordinates from explicit coords, activeHotspots, fable.hotspots, or 50/52 fallback, and auto-dismisses', () => {
    const { result } = renderHook(() => useWordCallout(ACTIVE_HOTSPOTS));

    // Dismissing when inactive is a safe no-op
    act(() => {
      result.current.dismissWordCallout();
    });
    expect(result.current.activeCallout).toBeNull();

    // 1. Explicit coords
    act(() => {
      result.current.openWordCallout(
        FABLE_WITH_HOTSPOTS,
        'word_liontari' as GreekAudioId,
        { xPct: 77, yPct: 88 },
      );
    });
    expect(result.current.activeCallout).toEqual({
      fableId: 'lion-and-mouse',
      wordId: 'word_liontari',
      xPct: 77,
      yPct: 88,
    });

    // 2. Re-opening before timeout clears previous timer and uses activeHotspots
    act(() => {
      vi.advanceTimersByTime(3000);
      result.current.openWordCallout(FABLE_WITH_HOTSPOTS, 'word_liontari' as GreekAudioId);
    });
    expect(result.current.activeCallout).toEqual({
      fableId: 'lion-and-mouse',
      wordId: 'word_liontari',
      xPct: 33,
      yPct: 44,
    });

    // Should NOT dismiss at 1500ms (which would have been 4500ms from first callout)
    act(() => {
      vi.advanceTimersByTime(1500);
    });
    expect(result.current.activeCallout).not.toBeNull();

    // Dismisses after full 4500ms from second callout
    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.activeCallout).toBeNull();

    // 3. Falls back to fable.hotspots when not in activeHotspots
    act(() => {
      result.current.openWordCallout(FABLE_WITH_HOTSPOTS, 'word_elia' as GreekAudioId);
    });
    expect(result.current.activeCallout).toEqual({
      fableId: 'lion-and-mouse',
      wordId: 'word_elia',
      xPct: 19,
      yPct: 32,
    });

    // Manual dismiss clears active timeout
    act(() => {
      result.current.dismissWordCallout();
    });
    expect(result.current.activeCallout).toBeNull();

    // 4. Falls back to (50, 52) when fable has no hotspots
    act(() => {
      result.current.openWordCallout(FABLE_WITHOUT_HOTSPOTS, 'word_asteri' as GreekAudioId);
    });
    expect(result.current.activeCallout).toEqual({
      fableId: 'bare-fable',
      wordId: 'word_asteri',
      xPct: 50,
      yPct: 52,
    });
  });

  it('clears pending timeout on unmount when a callout is open', () => {
    const clearSpy = vi.spyOn(window, 'clearTimeout');
    const { result, unmount } = renderHook(() => useWordCallout(ACTIVE_HOTSPOTS));

    act(() => {
      result.current.openWordCallout(FABLE_WITH_HOTSPOTS, 'word_liontari' as GreekAudioId);
    });

    unmount();
    expect(clearSpy).toHaveBeenCalled();
    clearSpy.mockRestore();
  });
});
