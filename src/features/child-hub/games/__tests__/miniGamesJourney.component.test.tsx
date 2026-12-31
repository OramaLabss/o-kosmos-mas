// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const {
  mockPlayGreekAudio,
  mockPlayGreekAudioSequence,
  mockPlayGreekLetterAudio,
  mockPlayTactileSfx,
  mockSetAudioMuted,
  mockTrackEvent,
} = vi.hoisted(() => ({
  mockPlayGreekAudio: vi.fn<(audioId: string) => void>(),
  mockPlayGreekAudioSequence: vi.fn<
    (ids: readonly string[], options?: { onComplete?: () => void }) => () => void
  >((_ids, options) => {
    options?.onComplete?.();
    return () => {};
  }),
  mockPlayGreekLetterAudio: vi.fn<(letter: string) => void>(),
  mockPlayTactileSfx: vi.fn<(sfx: string) => void>(),
  mockSetAudioMuted: vi.fn<(muted: boolean) => void>(),
  mockTrackEvent: vi.fn<(...args: unknown[]) => void>(),
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
  playGreekAudioSequence: (
    ids: readonly string[],
    options?: { onComplete?: () => void },
  ) => mockPlayGreekAudioSequence(ids, options),
  pickPraiseAudioId: () => 'ui_bravo',
  pickTryAgainAudioId: () => 'ui_prospathise_xana',
  pickStreakAudioId: () => 'ui_streak_01',
  pickHintAudioId: () => 'ui_hint_01',
  playGreekLetterAudio: (...args: [string]) => mockPlayGreekLetterAudio(...args),
  playTactileSfx: (...args: [string]) => mockPlayTactileSfx(...args),
  setAudioMuted: (...args: [boolean]) => mockSetAudioMuted(...args),
  isAudioMuted: () => false,
  stopGreekAudio: vi.fn<() => void>(),
  pauseGreekAudio: vi.fn<() => void>(),
  resumeGreekAudio: vi.fn<() => boolean>(() => false),
  seekGreekAudio: vi.fn<(fraction: number) => void>(),
  setGreekAudioVolume: vi.fn<(volume: number) => void>(),
  getActiveAudioId: vi.fn<() => null>(() => null),
  getGreekAudioPlaybackPosition: vi.fn<() => { currentTime: number; duration: number }>(() => ({
    currentTime: 0,
    duration: 0,
  })),
}));

vi.mock('../../../../services/soundEffects', () => ({
  playPop: (...args: unknown[]) => mockPlayTactileSfx('pop', ...(args as [])),
  playSuccess: (...args: unknown[]) => mockPlayTactileSfx('success', ...(args as [])),
  playError: (...args: unknown[]) => mockPlayTactileSfx('error', ...(args as [])),
  playSparkle: (...args: unknown[]) => mockPlayTactileSfx('sparkle', ...(args as [])),
}));

vi.mock('../../../../services/analyticsTracker', () => ({
  trackEvent: (...args: unknown[]) => mockTrackEvent(...args),
  trackGameCompleted: (...args: unknown[]) => mockTrackEvent('game_completed', ...args),
}));

import { filterWordsByTheme } from '../../../../core/islandQuests';
import { DEFAULT_VOCABULARY_WORDS, normalizeGreekLetters } from '../../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../../core/types';
import { AgoraMemoryGame } from '../AgoraMemoryGame';
import { GreekLetterBuilderGame } from '../GreekLetterBuilderGame';
import { ListenAndMatchGame } from '../ListenAndMatchGame';

const SMALL_EMOJI_WORDS: VocabularyWord[] = [
  { id: 'word_milo', wordEl: 'μήλο', wordEn: 'Apple', phonetic: 'MEE-lo', category: 'food', audioUrlEl: '/audio/word_milo.mp3', imageUrl: null },
  { id: 'word_gala', wordEl: 'γάλα', wordEn: 'Milk', phonetic: 'GHA-la', category: 'food', audioUrlEl: '/audio/word_gala.mp3', imageUrl: null },
  { id: 'word_nero', wordEl: 'νερό', wordEn: 'Water', phonetic: 'ne-RO', category: 'food', audioUrlEl: '/audio/word_nero.mp3', imageUrl: null },
  { id: 'word_meli', wordEl: 'μέλι', wordEn: 'Honey', phonetic: 'ME-lee', category: 'food', audioUrlEl: '/audio/word_meli.mp3', imageUrl: null },
  { id: 'word_tyri', wordEl: 'τυρί', wordEn: 'Cheese', phonetic: 'tee-REE', category: 'food', audioUrlEl: '/audio/word_tyri.mp3', imageUrl: null },
];

const SHORT_BUILDER_WORDS: VocabularyWord[] = [
  { id: 'word_ena', wordEl: 'ένα', wordEn: 'One', phonetic: 'E-na', category: 'numbers', audioUrlEl: '/audio/word_ena.mp3', imageUrl: null },
  { id: 'word_dyo', wordEl: 'δύο', wordEn: 'Two', phonetic: 'THEE-o', category: 'numbers', audioUrlEl: '/audio/word_dyo.mp3', imageUrl: null },
  { id: 'word_tria', wordEl: 'τρία', wordEn: 'Three', phonetic: 'TREE-a', category: 'numbers', audioUrlEl: '/audio/word_tria.mp3', imageUrl: null },
  { id: 'word_pente', wordEl: 'πέντε', wordEn: 'Five', phonetic: 'PEN-de', category: 'numbers', audioUrlEl: '/audio/word_pente.mp3', imageUrl: null },
  { id: 'word_deka', wordEl: 'δέκα', wordEn: 'Ten', phonetic: 'THE-ka', category: 'numbers', audioUrlEl: '/audio/word_deka.mp3', imageUrl: null },
];

function solveCurrentBuilderRound(words: readonly VocabularyWord[]): void {
  const matchedWord = words.find((w) => screen.queryByText(w.wordEn) !== null);
  expect(matchedWord).toBeDefined();
  const letters = [...normalizeGreekLetters(matchedWord!.wordEl)];

  // Give the generous drop zone measurable geometry in jsdom so pointer drag lands in order
  const dropZone = screen.getByTestId('letter-builder-drop-zone');
  dropZone.getBoundingClientRect = () => ({
    left: 100,
    top: 100,
    width: 300,
    height: 100,
    right: 400,
    bottom: 200,
    x: 100,
    y: 100,
    toJSON: () => ({}),
  });

  let pointerId = 1;
  for (const letter of letters) {
    const enabledTile = screen
      .getAllByRole('button', { name: `Letter ${letter}` })
      .find((btn) => !(btn as HTMLButtonElement).disabled);
    expect(enabledTile).toBeDefined();
    fireEvent.pointerDown(enabledTile!, { pointerId, clientX: 150, clientY: 320, button: 0 });
    act(() => {
      window.dispatchEvent(new PointerEvent('pointermove', { pointerId, clientX: 160, clientY: 140 }));
      window.dispatchEvent(new PointerEvent('pointerup', { pointerId, clientX: 160, clientY: 140 }));
    });
    pointerId += 1;
  }
}

function advanceAutoCountdown5s(): void {
  for (let i = 0; i < 5; i += 1) {
    act(() => {
      vi.advanceTimersByTime(1000);
    });
  }
  // Flush the 0ms advance setTimeout scheduled when the countdown reaches zero.
  act(() => {
    vi.advanceTimersByTime(1);
  });
}

function playMemoryBoardWithMismatch(expectedVisualSelector: string[]): boolean {
  const hiddenCount = screen.getAllByRole('button', { name: 'Hidden Agora memory card' }).length;
  const knownPairKeys = new Map<number, string>();
  const unmatchedIndices = Array.from({ length: hiddenCount }, (_, i) => i);

  // Peek card 0, find a different card to force a real mismatch + flip-back
  const firstIdx = unmatchedIndices[0]!;
  const getHiddenButtons = () => screen.getAllByRole('button', { name: 'Hidden Agora memory card' });

  const tapByOriginalIdx = (origIdx: number, currentlyRevealedBefore: Set<number>): string => {
    const hiddenBefore = [...unmatchedIndices]
      .sort((a, b) => a - b)
      .filter((i) => !currentlyRevealedBefore.has(i));
    const pos = hiddenBefore.indexOf(origIdx);
    const btn = getHiddenButtons()[pos]!;
    mockPlayGreekAudio.mockClear();
    fireEvent.click(btn);
    const pairKey = mockPlayGreekAudio.mock.calls[0]?.[0] ?? '';
    knownPairKeys.set(origIdx, pairKey);
    return pairKey;
  };

  // Discover cards until we observe a mismatch and trigger flip-back
  const revealed = new Set<number>();
  const key0 = tapByOriginalIdx(firstIdx, revealed);
  revealed.add(firstIdx);

  let mismatchTriggered = false;
  for (let i = 1; i < hiddenCount; i += 1) {
    const keyI = tapByOriginalIdx(i, revealed);
    revealed.add(i);
    if (keyI !== key0) {
      mismatchTriggered = true;
      break;
    }
    revealed.clear();
    break;
  }

  for (const selector of expectedVisualSelector) {
    expect(document.querySelector(selector)).toBeTruthy();
  }

  if (mismatchTriggered) {
    act(() => {
      vi.advanceTimersByTime(850);
    });
  }

  // Re-open all cards greedily: pair any two known matching keys first, otherwise discover next
  const matched = new Set<number>();
  let guard = 0;
  while (matched.size < hiddenCount && guard < 40) {
    guard += 1;
    const remaining = Array.from({ length: hiddenCount }, (_, i) => i).filter((i) => !matched.has(i));

    // Check if two remaining indices share a known pairKey
    const byKey = new Map<string, number[]>();
    for (const idx of remaining) {
      const k = knownPairKeys.get(idx);
      if (k) {
        const list = byKey.get(k) ?? [];
        list.push(idx);
        byKey.set(k, list);
      }
    }
    const knownPair = [...byKey.values()].find((list) => list.length >= 2);
    if (knownPair) {
      const a = knownPair[0]!;
      const b = knownPair[1]!;
      tapByOriginalIdx(a, new Set(matched));
      tapByOriginalIdx(b, new Set([...matched, a]));
      matched.add(a);
      matched.add(b);
      continue;
    }

    // Flip first unknown, then check if its pair is already known; otherwise flip next unknown
    const unknown = remaining.filter((i) => !knownPairKeys.has(i));
    const pick1 = unknown[0] ?? remaining[0]!;
    const k1 = tapByOriginalIdx(pick1, new Set(matched));
    const partner = remaining.find((i) => i !== pick1 && knownPairKeys.get(i) === k1);
    if (partner !== undefined) {
      tapByOriginalIdx(partner, new Set([...matched, pick1]));
      matched.add(pick1);
      matched.add(partner);
      continue;
    }
    const pick2 = unknown.find((i) => i !== pick1) ?? remaining.find((i) => i !== pick1)!;
    const k2 = tapByOriginalIdx(pick2, new Set([...matched, pick1]));
    if (k1 === k2) {
      matched.add(pick1);
      matched.add(pick2);
    } else {
      mismatchTriggered = true;
      act(() => {
        vi.advanceTimersByTime(850);
      });
    }
  }

  expect(matched.size).toBe(hiddenCount);
  act(() => {
    vi.advanceTimersByTime(950);
  });

  return mismatchTriggered;
}

describe('Mini-Games full user journeys', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.spyOn(window, 'requestAnimationFrame').mockImplementation((cb) => {
      return window.setTimeout(() => cb(performance.now()), 16);
    });
    vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => {
      window.clearTimeout(id);
    });
    mockPlayGreekAudio.mockReset();
    mockPlayGreekAudioSequence.mockReset();
    mockPlayGreekAudioSequence.mockImplementation((_ids, options) => {
      options?.onComplete?.();
      return () => {};
    });
    mockPlayGreekLetterAudio.mockReset();
    mockPlayTactileSfx.mockReset();
    mockTrackEvent.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('completes ListenAndMatchGame with wrong guess recovery, disabled play button, 5s countdown, and completion card', () => {
    const onComplete = vi.fn<(result: MiniGameResult) => void>();
    render(<ListenAndMatchGame words={SMALL_EMOJI_WORDS} levelId="journey-lm" onComplete={onComplete} />);

    // Round 1: wrong guess recovery before picking the right card
    const firstListenBtn = screen.getByRole('button', { name: 'Play Greek word' }) as HTMLButtonElement;
    expect(firstListenBtn.disabled).toBe(false);
    mockPlayGreekAudio.mockClear();
    fireEvent.click(firstListenBtn);
    const firstTargetWord = SMALL_EMOJI_WORDS.find((w) => w.id === mockPlayGreekAudio.mock.calls[0]?.[0]);
    expect(firstTargetWord).toBeDefined();

    const wrongCard = screen
      .getAllByRole('button', { name: 'Choice picture card' })
      .find((btn) => !btn.textContent?.includes(firstTargetWord!.wordEn));
    expect(wrongCard).toBeDefined();
    fireEvent.click(wrongCard!);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_prospathise_xana');
    expect(screen.getByText(/Δοκίμασε άλλο/)).toBeTruthy();

    const firstRightCard = screen
      .getAllByRole('button', { name: 'Choice picture card' })
      .find((btn) => btn.textContent?.includes(firstTargetWord!.wordEn));
    expect(firstRightCard).toBeDefined();
    fireEvent.click(firstRightCard!);
    expect((screen.getByRole('button', { name: 'Play Greek word' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: /\(5s\)/ })).toBeTruthy();
    advanceAutoCountdown5s();

    // Remaining 4 rounds: solve cleanly and let 5s countdown advance
    for (let roundNum = 1; roundNum < 5; roundNum += 1) {
      const listenBtn = screen.getByRole('button', { name: 'Play Greek word' }) as HTMLButtonElement;
      expect(listenBtn.disabled).toBe(false);

      mockPlayGreekAudio.mockClear();
      fireEvent.click(listenBtn);
      const targetWord = SMALL_EMOJI_WORDS.find((w) => w.id === mockPlayGreekAudio.mock.calls[0]?.[0]);
      expect(targetWord).toBeDefined();

      const rightCard = screen
        .getAllByRole('button', { name: 'Choice picture card' })
        .find((btn) => btn.textContent?.includes(targetWord!.wordEn));
      expect(rightCard).toBeDefined();
      fireEvent.click(rightCard!);

      expect((screen.getByRole('button', { name: 'Play Greek word' }) as HTMLButtonElement).disabled).toBe(true);
      expect(screen.getByRole('button', { name: /\(5s\)/ })).toBeTruthy();
      advanceAutoCountdown5s();
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    const result = onComplete.mock.calls[0]![0];
    expect(result.gameType).toBe('listen_match');
    expect(result.attempts).toBe(6); // 5 rounds + 1 wrong tap
    expect(screen.getByText(/4\/5 First Try/)).toBeTruthy();
  });

  it('completes GreekLetterBuilderGame with tap-to-hear, drag-to-slot placement, 5s countdown, and level progression', () => {
    const onComplete = vi.fn<(result: MiniGameResult) => void>();
    render(<GreekLetterBuilderGame words={SHORT_BUILDER_WORDS} levelId="journey-lb" onComplete={onComplete} />);

    for (let roundNum = 0; roundNum < 5; roundNum += 1) {
      mockPlayGreekLetterAudio.mockClear();
      solveCurrentBuilderRound(SHORT_BUILDER_WORDS);

      // Every dragged letter played its phonics sound, showed fireworks, and started 4s countdown
      expect(mockPlayGreekLetterAudio).toHaveBeenCalled();
      expect(screen.getByTestId('fireworks-celebration-overlay')).toBeTruthy();
      expect(screen.getByRole('button', { name: /\(4s\)/ })).toBeTruthy();

      // Auto-advance after countdown
      advanceAutoCountdown5s();
    }

    expect(onComplete).toHaveBeenCalledTimes(1);
    const result = onComplete.mock.calls[0]![0];
    expect(result.gameType).toBe('letter_builder');
    expect(result.starsEarned).toBe(3);
    expect(screen.getByText(/Πάπυρος Σοφίας/)).toBeTruthy();

    // Advance from Level 1 to Level 2
    fireEvent.click(screen.getByRole('button', { name: /Level 2/ }));
    expect(screen.getByRole('button', { name: 'Επ. 2 • Medium' }).getAttribute('aria-pressed')).toBe('true');
  });

  it('completes AgoraMemoryGame across colours (paint splatters), shapes, and mixed modes', () => {
    // Deterministic seed so card shuffle never accidentally pairs every adjacent card
    let rngStep = 0;
    const rngValues = [0.42, 0.57, 0.89];
    vi.spyOn(Math, 'random').mockImplementation(() => rngValues[rngStep++ % rngValues.length]!);

    const colorWords = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, 'colors');
    const shapeWords = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, 'shapes');
    const mixedWords = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, 'colors_shapes');

    const onColorsComplete = vi.fn<(r: MiniGameResult) => void>();
    const { unmount: unmountColors } = render(
      <AgoraMemoryGame words={colorWords} themeKey="colors" onComplete={onColorsComplete} />,
    );
    expect(playMemoryBoardWithMismatch(['[data-visual-kind="paint-splatter"]'])).toBe(true);
    expect(onColorsComplete).toHaveBeenCalledTimes(1);
    unmountColors();

    const onShapesComplete = vi.fn<(r: MiniGameResult) => void>();
    const { unmount: unmountShapes } = render(
      <AgoraMemoryGame words={shapeWords} themeKey="shapes" onComplete={onShapesComplete} />,
    );
    expect(playMemoryBoardWithMismatch(['[data-visual-kind="shape-svg"]'])).toBe(true);
    expect(onShapesComplete).toHaveBeenCalledTimes(1);
    unmountShapes();

    const onMixedComplete = vi.fn<(r: MiniGameResult) => void>();
    render(<AgoraMemoryGame words={mixedWords} themeKey="colors_shapes" onComplete={onMixedComplete} />);
    expect(
      playMemoryBoardWithMismatch(['[data-visual-kind="paint-splatter"], [data-visual-kind="shape-svg"]']),
    ).toBe(true);
    expect(onMixedComplete).toHaveBeenCalledTimes(1);
  });
});
