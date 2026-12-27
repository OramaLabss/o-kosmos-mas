// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  LetterBuilderRound,
  LetterTile,
  MiniGameLevel,
} from '../../../../core/miniGamesEngine';
import type { MiniGameResult, VocabularyWord } from '../../../../core/types';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockPlayGreekLetterAudio = vi.fn<(letter: string) => void>();
const mockPlayTactileSfx = vi.fn<(sfx: string) => void>();
const mockShowToast = vi.fn<(toast: unknown) => void>();
const mockBuildRounds = vi.fn<
  (words: readonly VocabularyWord[], count: number, seed: number, lvl: MiniGameLevel) => LetterBuilderRound[]
>();
const mockCalcStars = vi.fn<(acc: number, hints: number) => { stars: 1 | 2 | 3; score: number }>();
const mockStartFlight = vi.fn<(params: { onLand: () => void; targetSlotIdx: number; tile: LetterTile }) => void>();
const mockClearFlights = vi.fn<() => void>();
let mockInFlightSlots = new Set<number>();
let mockInFlightTiles = new Set<string>();
let mockAutoAdvanceSeconds: number | null = 5;
let lastAutoAdvanceCb: (() => void) | null = null;

const makeRound = (idx: number, id: 'word_ena' | 'word_dyo', el: string, en: string): LetterBuilderRound => ({
  roundIndex: idx,
  word: { id, wordEl: el, wordEn: en, category: 'numbers', audioUrlEl: `/audio/${id}.mp3`, imageUrl: null },
  targetLetters: ['Α', 'Β'],
  tiles: [
    { tileId: `${idx}-t0`, letter: 'Α' },
    { tileId: `${idx}-t1`, letter: 'Β' },
    { tileId: `${idx}-t2`, letter: 'Γ' },
  ],
});

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../../core/miniGamesEngine', () => ({
  buildLetterBuilderRounds: (...args: [readonly VocabularyWord[], number, number, MiniGameLevel]) =>
    mockBuildRounds(...args),
  calculateMiniGameStars: (...args: [number, number]) => mockCalcStars(...args),
  MINI_GAME_LEVEL_META: {
    1: { level: 1, labelEl: 'Εύκολο', labelEn: 'Easy', shortEl: 'Εύκολο', shortEn: 'Easy', memoryPairs: 4 },
    2: { level: 2, labelEl: 'Μέτριο', labelEn: 'Medium', shortEl: 'Μέτριο', shortEn: 'Medium', memoryPairs: 6 },
    3: { level: 3, labelEl: 'Δύσκολο', labelEn: 'Hard', shortEl: 'Δύσκολο', shortEn: 'Hard', memoryPairs: 8 },
  },
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
  playGreekLetterAudio: (...args: [string]) => mockPlayGreekLetterAudio(...args),
  playTactileSfx: (...args: [string]) => mockPlayTactileSfx(...args),
}));

vi.mock('../../../../store/useToastStore', () => ({
  showToast: (...args: [unknown]) => mockShowToast(...args),
}));

vi.mock('../FlyingLetterOverlay', () => ({
  FlyingLetterOverlay: () => <div data-testid="flying-overlay" />,
  useFlyingLetters: () => ({
    flyingLetters: [],
    inFlightTileIds: mockInFlightTiles,
    inFlightSlotIndices: mockInFlightSlots,
    startLetterFlight: (params: { onLand: () => void; targetSlotIdx: number; tile: LetterTile }) => {
      mockStartFlight(params);
      params.onLand();
    },
    clearInFlightAnimations: () => mockClearFlights(),
  }),
}));

vi.mock('../LetterBuilderBoard', () => ({
  getTileVariantClass: () => 'myth-btn-cobalt',
  LetterBuilderBoard: ({
    round,
    slots,
    roundMismatch,
    onTileTap,
    onSlotTap,
    onClear,
    onHint,
    onRegisterSlotRef,
    onRegisterTileRef,
  }: {
    round: LetterBuilderRound;
    slots: readonly (LetterTile | null)[];
    roundMismatch: boolean;
    onTileTap: (tile: LetterTile, idx: number) => void;
    onSlotTap: (slotIdx: number) => void;
    onClear: () => void;
    onHint: () => void;
    onRegisterSlotRef: (idx: number, el: HTMLButtonElement | null) => void;
    onRegisterTileRef: (id: string, el: HTMLButtonElement | null) => void;
  }) => (
    <div data-testid="board" data-mismatch={String(roundMismatch)}>
      <div data-testid="slots-view">{slots.map((s) => s?.letter ?? '_').join('')}</div>
      {round.tiles.map((t, i) => (
        <button
          key={t.tileId}
          ref={(el) => onRegisterTileRef(t.tileId, el)}
          type="button"
          onClick={() => onTileTap(t, i)}
        >
          tile-{t.letter}
        </button>
      ))}
      {slots.map((_, i) => (
        <button key={i} ref={(el) => onRegisterSlotRef(i, el)} type="button" onClick={() => onSlotTap(i)}>
          slot-{i}
        </button>
      ))}
      <button type="button" onClick={onClear}>
        clear
      </button>
      <button type="button" onClick={onHint}>
        hint
      </button>
    </div>
  ),
}));

vi.mock('../MiniGameLevelSelector', () => ({
  MiniGameLevelSelector: ({ onSelectLevel }: { onSelectLevel: (l: MiniGameLevel) => void }) => (
    <button type="button" onClick={() => onSelectLevel(3)}>
      level-3
    </button>
  ),
}));

vi.mock('../MiniGameCompleteCard', () => ({
  MiniGameCompleteCard: ({
    result,
    statLabel,
    onNextLevel,
    onPlayAgain,
  }: {
    result: MiniGameResult;
    statLabel: string;
    onNextLevel?: () => void;
    onPlayAgain: () => void;
  }) => (
    <div data-testid="complete-card">
      <span>stat:{statLabel}</span>
      <span>souvenir:{result.souvenir?.type ?? 'none'}</span>
      {onNextLevel ? (
        <button type="button" onClick={onNextLevel}>
          next-level
        </button>
      ) : null}
      <button type="button" onClick={onPlayAgain}>
        play-again
      </button>
    </div>
  ),
}));

vi.mock('../useAutoAdvanceCountdown', () => ({
  useAutoAdvanceCountdown: (_active: boolean, onAdvance: () => void) => {
    lastAutoAdvanceCb = onAdvance;
    return mockAutoAdvanceSeconds;
  },
}));

import { GreekLetterBuilderGame } from '../GreekLetterBuilderGame';

describe('GreekLetterBuilderGame', () => {
  beforeEach(() => {
    mockPlayGreekAudio.mockReset();
    mockPlayGreekLetterAudio.mockReset();
    mockPlayTactileSfx.mockReset();
    mockShowToast.mockReset();
    mockStartFlight.mockReset();
    mockClearFlights.mockReset();
    mockCalcStars.mockReset().mockReturnValue({ stars: 3, score: 100 });
    mockBuildRounds.mockReset().mockReturnValue([
      makeRound(0, 'word_ena', 'ένα', 'One'),
      makeRound(1, 'word_dyo', 'δύο', 'Two'),
    ]);
    mockInFlightSlots = new Set();
    mockInFlightTiles = new Set();
    mockAutoAdvanceSeconds = 5;
    lastAutoAdvanceCb = null;
  });

  afterEach(() => {
    cleanup();
  });

  it('returns null when no rounds are generated', () => {
    mockBuildRounds.mockReturnValue([]);
    const { container } = render(
      <GreekLetterBuilderGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />,
    );
    expect(container.firstChild).toBeNull();
  });

  it('handles mismatch, slot removal, clear, hint relocation, solving rounds, and completing game', () => {
    const onComplete = vi.fn<(r: MiniGameResult) => void>();
    render(<GreekLetterBuilderGame words={[]} levelId="lb-1" onComplete={onComplete} />);

    // Tap wrong tile order: Β then Α -> mismatch
    fireEvent.click(screen.getByRole('button', { name: 'tile-Β' }));
    expect(mockPlayGreekLetterAudio).toHaveBeenCalledWith('Β');
    fireEvent.click(screen.getByRole('button', { name: 'tile-Α' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_prospathise_xana');
    expect(screen.getByTestId('board').getAttribute('data-mismatch')).toBe('true');
    expect(screen.getByText(/Owl Hint/)).toBeTruthy();

    // Hint pulls misplaced 'Α' from slot 1 into slot 0
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');
    expect(screen.getByTestId('slots-view').textContent).toBe('Α_');

    // Clear resets slots
    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    expect(screen.getByTestId('slots-view').textContent).toBe('__');
    expect(mockClearFlights).toHaveBeenCalled();

    // Place Α, remove it by tapping slot-0, then solve with Α then Β
    fireEvent.click(screen.getByRole('button', { name: 'tile-Α' }));
    fireEvent.click(screen.getByRole('button', { name: 'slot-0' }));
    expect(screen.getByTestId('slots-view').textContent).toBe('__');

    // Solve round 1 with Α then Β, then verify solved guards ignore tile/clear/hint clicks
    fireEvent.click(screen.getByRole('button', { name: 'tile-Α' }));
    fireEvent.click(screen.getByRole('button', { name: 'tile-Β' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_bravo');
    expect(mockShowToast).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next Word (5s)' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'tile-Γ' }));
    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    expect(screen.getByTestId('slots-view').textContent).toBe('ΑΒ');

    // Advance to round 2 via button
    fireEvent.click(screen.getByRole('button', { name: /Next Word/ }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_dyo');

    // Solve round 2 first-try using hint + tile
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    fireEvent.click(screen.getByRole('button', { name: 'tile-Β' }));
    act(() => {
      lastAutoAdvanceCb?.();
    });

    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_telos_paichnidiou');
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId('complete-card').textContent).toContain('stat:1/2 Words');
    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:olympus_scroll');

    // Next level button resets to level 2
    fireEvent.click(screen.getByRole('button', { name: 'next-level' }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_ena');
  });

  it('hides next-level button after finishing level 3 and hides countdown suffix when seconds is 0', () => {
    mockCalcStars.mockReturnValue({ stars: 1, score: 50 });
    mockAutoAdvanceSeconds = 0;

    render(<GreekLetterBuilderGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);

    fireEvent.click(screen.getByRole('button', { name: 'level-3' }));
    fireEvent.click(screen.getByRole('button', { name: 'tile-Α' }));
    fireEvent.click(screen.getByRole('button', { name: 'tile-Β' }));
    expect(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next Word' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next Word' }));
    fireEvent.click(screen.getByRole('button', { name: 'tile-Α' }));
    fireEvent.click(screen.getByRole('button', { name: 'tile-Β' }));
    fireEvent.click(screen.getByRole('button', { name: 'Δες Αστέρια • Finish' }));

    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:none');
    expect(screen.queryByRole('button', { name: 'next-level' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'play-again' }));
    expect(screen.getByTestId('board')).toBeTruthy();
  });

  it('ignores tile taps and hints when all slots are in flight', () => {
    mockInFlightSlots = new Set([0, 1]);
    render(<GreekLetterBuilderGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);

    fireEvent.click(screen.getByRole('button', { name: 'tile-Α' }));
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    fireEvent.click(screen.getByRole('button', { name: 'slot-0' }));

    expect(mockStartFlight).not.toHaveBeenCalled();
  });

  it('ignores hint when no candidate tile matches the needed letter and handles empty reset rounds', () => {
    mockBuildRounds.mockReturnValueOnce([
      {
        roundIndex: 0,
        word: {
          id: 'word_ena',
          wordEl: 'ωμέγα',
          wordEn: 'Omega',
          category: 'alphabet',
          audioUrlEl: '/audio/word_ena.mp3',
          imageUrl: null,
        },
        targetLetters: ['Ω'],
        tiles: [{ tileId: 'only-x', letter: 'Χ' }],
      },
    ]);

    render(<GreekLetterBuilderGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    expect(mockStartFlight).not.toHaveBeenCalled();

    // Subsequent resetForLevel call receives empty rounds
    mockBuildRounds.mockReturnValue([]);
    fireEvent.click(screen.getByRole('button', { name: 'level-3' }));
    expect(screen.queryByTestId('board')).toBeNull();
  });
});
