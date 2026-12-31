// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AgoraMemoryCard, MiniGameLevel } from '../../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../../core/types';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockPlayTactileSfx = vi.fn<(sfx: string) => void>();
const mockShowToast = vi.fn<(toast: unknown) => void>();
const mockBuildDeck = vi.fn<
  (words: readonly VocabularyWord[], pairs: number, seed: number, lvl: MiniGameLevel) => AgoraMemoryCard[]
>();
const mockCalcStars = vi.fn<(acc: number, hints: number) => { stars: 1 | 2 | 3; score: number }>();

const wordA: VocabularyWord = {
  id: 'word_mple',
  wordEl: 'μπλε',
  wordEn: 'Blue',
  category: 'colors',
  audioUrlEl: '/audio/word_mple.mp3',
  imageUrl: null,
};

const wordB: VocabularyWord = {
  id: 'word_kokkino',
  wordEl: 'κόκκινο',
  wordEn: 'Red',
  category: 'colors',
  audioUrlEl: '/audio/word_kokkino.mp3',
  imageUrl: null,
};

const defaultDeck: AgoraMemoryCard[] = [
  { cardId: 'a1', pairKey: 'word_mple', word: wordA },
  { cardId: 'b1', pairKey: 'word_kokkino', word: wordB },
  { cardId: 'a2', pairKey: 'word_mple', word: wordA },
  { cardId: 'b2', pairKey: 'word_kokkino', word: wordB },
];

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children, tone }: { children: ReactNode; tone?: string }) => (
    <span data-testid="badge" data-tone={tone}>
      {children}
    </span>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../../core/miniGamesEngine', () => ({
  buildAgoraMemoryDeck: (...args: [readonly VocabularyWord[], number, number, MiniGameLevel]) =>
    mockBuildDeck(...args),
  calculateMiniGameStars: (...args: [number, number]) => mockCalcStars(...args),
  formatGreekWordWithArticle: (_id: string, wordEl: string) => wordEl,
  MINI_GAME_LEVEL_META: {
    1: { level: 1, labelEl: 'Εύκολο', labelEn: 'Easy', shortEl: 'Εύκολο', shortEn: 'Easy', memoryPairs: 4 },
    2: { level: 2, labelEl: 'Μέτριο', labelEn: 'Medium', shortEl: 'Μέτριο', shortEn: 'Medium', memoryPairs: 6 },
    3: { level: 3, labelEl: 'Δύσκολο', labelEn: 'Hard', shortEl: 'Δύσκολο', shortEn: 'Hard', memoryPairs: 8 },
  },
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
  playTactileSfx: (...args: [string]) => mockPlayTactileSfx(...args),
}));

vi.mock('../../../../store/useToastStore', () => ({
  showToast: (...args: [unknown]) => mockShowToast(...args),
}));

vi.mock('../MemoryCardVisual', () => ({
  MemoryCardVisual: ({ word }: { word: VocabularyWord }) => (
    <div data-testid={`visual-${word.id}`}>{word.wordEn}</div>
  ),
}));

vi.mock('../MiniGameLevelSelector', () => ({
  MiniGameLevelSelector: ({
    gameLevel,
    onSelectLevel,
  }: {
    gameLevel: MiniGameLevel;
    onSelectLevel: (lvl: MiniGameLevel) => void;
  }) => (
    <div data-testid="level-selector" data-level={gameLevel}>
      <button type="button" onClick={() => onSelectLevel(2)}>
        Set Level 2
      </button>
      <button type="button" onClick={() => onSelectLevel(3)}>
        Set Level 3
      </button>
    </div>
  ),
}));

vi.mock('../MiniGameCompleteCard', () => ({
  MiniGameCompleteCard: ({
    result,
    statLabel,
    nextLevelLabel,
    onNextLevel,
    onPlayAgain,
  }: {
    result: MiniGameResult;
    statLabel: string;
    nextLevelLabel?: string;
    onNextLevel?: () => void;
    onPlayAgain: () => void;
  }) => (
    <div data-testid="complete-card">
      <span>stars:{result.starsEarned}</span>
      <span>stat:{statLabel}</span>
      <span>souvenir:{result.souvenir?.type ?? 'none'}</span>
      {onNextLevel ? (
        <button type="button" onClick={onNextLevel}>
          {nextLevelLabel}
        </button>
      ) : null}
      <button type="button" onClick={onPlayAgain}>
        Play Again
      </button>
    </div>
  ),
}));

import { AgoraMemoryGame } from '../AgoraMemoryGame';

describe('AgoraMemoryGame', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    mockPlayGreekAudio.mockReset();
    mockPlayTactileSfx.mockReset();
    mockShowToast.mockReset();
    mockBuildDeck.mockReset().mockReturnValue(defaultDeck);
    mockCalcStars.mockReset().mockReturnValue({ stars: 3, score: 100 });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('handles mismatch flip-back, checking lock, match completion, toast, and next-level progression', () => {
    const onComplete = vi.fn<(r: MiniGameResult) => void>();
    render(<AgoraMemoryGame words={[wordA, wordB]} levelId="lvl-1" onComplete={onComplete} />);

    // Initial hidden cards (4 cards = 2 pairs)
    let cards = screen.getAllByRole('button', { name: 'Hidden Agora memory card' });
    expect(cards).toHaveLength(4);

    // Flip mismatched pair (card 0 = Blue, card 1 = Red)
    fireEvent.click(cards[0]!);
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_mple');

    cards = screen.getAllByRole('button', { name: 'Hidden Agora memory card' });
    fireEvent.click(cards[0]!); // Now index 0 is Red (b1)
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_kokkino');
    expect(screen.getByText(/Keep looking for the matching pair/)).toBeTruthy();

    // Cards are locked while checking mismatch
    const lockedCards = screen.getAllByRole('button', { name: 'Hidden Agora memory card' });
    expect((lockedCards[0] as HTMLButtonElement).disabled).toBe(true);

    // Advance 850ms so mismatched cards flip back
    act(() => {
      vi.advanceTimersByTime(850);
    });
    expect(screen.getAllByRole('button', { name: 'Hidden Agora memory card' })).toHaveLength(4);

    // Match pair A (cards 0 and 2)
    let openButtons = screen.getAllByRole('button', { name: 'Hidden Agora memory card' });
    fireEvent.click(openButtons[0]!);
    openButtons = screen.getAllByRole('button', { name: 'Hidden Agora memory card' });
    fireEvent.click(openButtons[1]!); // a2 is now index 1 of remaining hidden
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');
    expect(screen.getByText(/Ταίριαξες «μπλε» \(Blue\)/)).toBeTruthy();

    act(() => {
      vi.advanceTimersByTime(650);
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_bravo');

    // Match pair B (final 2 hidden cards)
    const remaining = screen.getAllByRole('button', { name: 'Hidden Agora memory card' });
    fireEvent.click(remaining[0]!);
    fireEvent.click(remaining[1]!);

    expect(mockShowToast).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_telos_paichnidiou');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:aegean_amphora');
    expect(screen.getByTestId('complete-card').textContent).toContain('stat:3 Moves');

    // Progress to Level 2
    fireEvent.click(screen.getByRole('button', { name: /Level 2/ }));
    expect(screen.getByTestId('level-selector').getAttribute('data-level')).toBe('2');
  });

  it('switches themes after completing level 3 for colors and shapes, and omits next button otherwise', () => {
    mockCalcStars.mockReturnValue({ stars: 2, score: 80 });
    const onSwitchTheme = vi.fn<(next: string) => void>();

    const { rerender } = render(
      <AgoraMemoryGame
        words={[wordA, wordB]}
        themeKey="colors"
        onComplete={vi.fn<(r: MiniGameResult) => void>()}
        onSwitchTheme={onSwitchTheme}
      />,
    );

    // Jump to level 3
    fireEvent.click(screen.getByRole('button', { name: 'Set Level 3' }));

    // Complete deck in 2 moves
    fireEvent.click(screen.getAllByRole('button', { name: 'Hidden Agora memory card' })[0]!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hidden Agora memory card' })[1]!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hidden Agora memory card' })[0]!);
    fireEvent.click(screen.getAllByRole('button', { name: 'Hidden Agora memory card' })[0]!);

    act(() => {
      vi.advanceTimersByTime(950);
    });
    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:none');
    fireEvent.click(screen.getByRole('button', { name: /Next: Shapes/ }));
    expect(onSwitchTheme).toHaveBeenCalledWith('shapes');

    // Re-render as shapes theme and trigger Play Again -> complete -> switch to colors_shapes
    rerender(
      <AgoraMemoryGame
        words={[wordA, wordB]}
        themeKey="shapes"
        onComplete={vi.fn<(r: MiniGameResult) => void>()}
        onSwitchTheme={onSwitchTheme}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: /Play Mixed!/ }));
    expect(onSwitchTheme).toHaveBeenCalledWith('colors_shapes');

    // When onSwitchTheme is absent on level 3, no next button renders, and Play Again resets the board
    rerender(
      <AgoraMemoryGame
        words={[wordA, wordB]}
        themeKey="colors_shapes"
        onComplete={vi.fn<(r: MiniGameResult) => void>()}
      />,
    );
    expect(screen.queryByRole('button', { name: /Next:/ })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Play Again' }));
    expect(screen.getAllByRole('button', { name: 'Hidden Agora memory card' })).toHaveLength(4);
  });

  it('uses medium and wide grid columns for 6-pair and 8-pair decks and cleans up timers on unmount', () => {
    const makePairDeck = (pairCount: number): AgoraMemoryCard[] =>
      Array.from({ length: pairCount * 2 }, (_, idx) => {
        const pairNum = Math.floor(idx / 2);
        return {
          cardId: `c-${idx}`,
          pairKey: `word_mple` as const,
          word: { ...wordA, wordEl: `w${pairNum}` },
        };
      });

    mockBuildDeck.mockReturnValue(makePairDeck(6));
    const { container, rerender, unmount } = render(
      <AgoraMemoryGame words={[wordA]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />,
    );
    expect(container.querySelector('.grid-cols-3')).toBeTruthy();

    mockBuildDeck.mockReturnValue(makePairDeck(8));
    rerender(<AgoraMemoryGame words={[wordA, wordB]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);
    fireEvent.click(screen.getByRole('button', { name: 'Set Level 2' }));
    expect(container.querySelector('.grid-cols-4')).toBeTruthy();

    unmount();
    act(() => {
      vi.advanceTimersByTime(2000);
    });
    expect(mockPlayGreekAudio).not.toHaveBeenCalledWith('ui_bravo');
  });
});
