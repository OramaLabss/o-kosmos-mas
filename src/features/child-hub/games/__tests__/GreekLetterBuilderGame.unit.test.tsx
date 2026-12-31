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
import type { UseLetterDragAndDropParams } from '../useLetterDragAndDrop';

const mockPlayGreekAudio = vi.fn<(id: string) => void>();
const mockPlayGreekAudioSequence = vi.fn<
  (ids: readonly string[], options?: { initialDelayMs?: number; onComplete?: () => void }) => () => void
>((_ids, options) => {
  options?.onComplete?.();
  return () => {};
});
const mockStopGreekAudio = vi.fn<() => void>();
const mockPlayGreekLetterAudio = vi.fn<(letter: string) => void>();
const mockPlayTactileSfx = vi.fn<(sfx: string) => void>();
const mockShowToast = vi.fn<(toast: unknown) => void>();
const mockBuildRounds = vi.fn<
  (words: readonly VocabularyWord[], count: number, seed: number, lvl: MiniGameLevel) => LetterBuilderRound[]
>();
const mockCalcStars = vi.fn<(acc: number, hints: number) => { stars: 1 | 2 | 3; score: number }>();
const mockStartFlight = vi.fn<(params: { onLand: () => void; targetSlotIdx: number; tile: LetterTile }) => void>();
const mockClearFlights = vi.fn<() => void>();
const mockCancelDrag = vi.fn<() => void>();
let mockInFlightSlots = new Set<number>();
let mockInFlightTiles = new Set<string>();
let mockAutoAdvanceSeconds: number | null = 5;
let lastAutoAdvanceCb: (() => void) | null = null;
let lastDragParams: UseLetterDragAndDropParams | null = null;

const makeRound = (idx: number, id: 'word_ena' | 'word_dyo', el: string, en: string): LetterBuilderRound => ({
  roundIndex: idx,
  word: { id, wordEl: el, wordEn: en, category: 'numbers', audioUrlEl: `/audio/${id}.mp3`, imageUrl: null },
  targetLetters: ['α', 'β'],
  tiles: [
    { tileId: `${idx}-t0`, letter: 'α' },
    { tileId: `${idx}-t1`, letter: 'β' },
    { tileId: `${idx}-t2`, letter: 'γ' },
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
  formatGreekWordWithArticle: (_id: string, wordEl: string) => wordEl,
  getTonosTargetIndex: (wordEl: string) => (wordEl === 'ένα' ? 0 : null),
  MINI_GAME_LEVEL_META: {
    1: { level: 1, labelEl: 'Εύκολο', labelEn: 'Easy', shortEl: 'Εύκολο', shortEn: 'Easy', memoryPairs: 4 },
    2: { level: 2, labelEl: 'Μέτριο', labelEn: 'Medium', shortEl: 'Μέτριο', shortEn: 'Medium', memoryPairs: 6 },
    3: { level: 3, labelEl: 'Δύσκολο', labelEn: 'Hard', shortEl: 'Δύσκολο', shortEn: 'Hard', memoryPairs: 8 },
  },
}));

vi.mock('../../../../services/mythAudio', () => ({
  playGreekAudio: (...args: [string]) => mockPlayGreekAudio(...args),
  playGreekAudioSequence: (
    ...args: [readonly string[], { initialDelayMs?: number; onComplete?: () => void }?]
  ) => mockPlayGreekAudioSequence(...args),
  stopGreekAudio: () => mockStopGreekAudio(),
  pickPraiseAudioId: () => 'ui_bravo',
  pickTryAgainAudioId: () => 'ui_prospathise_xana',
  pickStreakAudioId: () => 'ui_streak_01',
  pickHintAudioId: () => 'ui_hint_01',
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

vi.mock('../useLetterDragAndDrop', () => ({
  useLetterDragAndDrop: (params: UseLetterDragAndDropParams) => {
    lastDragParams = params;
    return {
      activeDrag: null,
      startTilePointerDown: vi.fn<() => void>(),
      startSlotPointerDown: vi.fn<() => void>(),
      cancelDrag: mockCancelDrag,
    };
  },
}));

vi.mock('../LetterBuilderBoard', () => ({
  getTileVariantClass: () => 'myth-btn-cobalt',
  LetterBuilderStatusBanner: ({
    roundSolved,
    awaitingTonos,
    roundMismatch,
    isLastRound,
    autoAdvanceSeconds,
    onNextOrFinish,
  }: {
    roundSolved: boolean;
    awaitingTonos: boolean;
    roundMismatch: boolean;
    isLastRound: boolean;
    autoAdvanceSeconds: number | null;
    onNextOrFinish: () => void;
  }) => (
    <div data-testid="status-banner">
      {roundSolved ? (
        <button type="button" onClick={onNextOrFinish}>
          {isLastRound ? 'Δες Αστέρια • Finish' : 'Επόμενη Λέξη • Next Word'}
          {autoAdvanceSeconds !== null && autoAdvanceSeconds > 0
            ? ` (${autoAdvanceSeconds}s)`
            : ''}
        </button>
      ) : awaitingTonos ? (
        <span>Tap the stressed vowel</span>
      ) : roundMismatch ? (
        <span>Owl Hint</span>
      ) : (
        <span>Drag letters</span>
      )}
    </div>
  ),
  LetterBuilderBoard: ({
    round,
    slots,
    roundMismatch,
    awaitingTonos,
    onTonosTap,
    onClear,
    onHint,
    onRegisterSlotBoxRef,
    onRegisterSlotRef,
    onRegisterTileRef,
  }: {
    round: LetterBuilderRound;
    slots: readonly (LetterTile | null)[];
    roundMismatch: boolean;
    awaitingTonos?: boolean;
    onTonosTap?: (idx: number) => void;
    onClear: () => void;
    onHint: () => void;
    onRegisterSlotBoxRef: (el: HTMLDivElement | null) => void;
    onRegisterSlotRef: (idx: number, el: HTMLButtonElement | null) => void;
    onRegisterTileRef: (id: string, el: HTMLButtonElement | null) => void;
  }) => (
    <div ref={onRegisterSlotBoxRef} data-testid="board" data-mismatch={String(roundMismatch)} data-tonos={String(Boolean(awaitingTonos))}>
      <div data-testid="slots-view">{slots.map((s) => s?.letter ?? '_').join('')}</div>
      {round.tiles.map((t) => (
        <button
          key={t.tileId}
          ref={(el) => onRegisterTileRef(t.tileId, el)}
          type="button"
          onClick={() => lastDragParams?.onTapLetter(t.letter)}
        >
          tap-{t.letter}
        </button>
      ))}
      {slots.map((_, i) => (
        <button key={i} ref={(el) => onRegisterSlotRef(i, el)} type="button" onClick={() => onTonosTap?.(i)}>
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
    mockPlayGreekAudioSequence.mockReset();
    mockPlayGreekAudioSequence.mockImplementation((_ids, options) => {
      options?.onComplete?.();
      return () => {};
    });
    mockStopGreekAudio.mockReset();
    mockPlayGreekLetterAudio.mockReset();
    mockPlayTactileSfx.mockReset();
    mockShowToast.mockReset();
    mockStartFlight.mockReset();
    mockClearFlights.mockReset();
    mockCancelDrag.mockReset();
    mockCalcStars.mockReset().mockReturnValue({ stars: 3, score: 100 });
    mockBuildRounds.mockReset().mockReturnValue([
      makeRound(0, 'word_ena', 'ένα', 'One'),
      makeRound(1, 'word_dyo', 'δύο', 'Two'),
    ]);
    mockInFlightSlots = new Set();
    mockInFlightTiles = new Set();
    mockAutoAdvanceSeconds = 5;
    lastAutoAdvanceCb = null;
    lastDragParams = null;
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

  it('plays sound on tap, handles drag-drop placement/removal/move, hint, and completes game', () => {
    const onComplete = vi.fn<(r: MiniGameResult) => void>();
    render(<GreekLetterBuilderGame words={[]} levelId="lb-1" onComplete={onComplete} />);

    // Round 1 automatically speaks the new word on mount
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_ena');

    // Tapping a letter only plays sound (does not place into slot)
    fireEvent.click(screen.getByRole('button', { name: 'tap-α' }));
    expect(mockPlayGreekLetterAudio).toHaveBeenCalledWith('α');
    expect(screen.getByTestId('slots-view').textContent).toBe('__');

    // Drag wrong order: β into slot 0, α into slot 1 -> mismatch speaks try-again + word
    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '0-t1', letter: 'β' }, 0);
      lastDragParams?.onDropTileToSlot({ tileId: '0-t0', letter: 'α' }, 1);
    });
    expect(mockPlayGreekAudioSequence).toHaveBeenCalledWith(
      ['ui_prospathise_xana', 'word_ena'],
      { initialDelayMs: 320 },
    );
    expect(screen.getByTestId('board').getAttribute('data-mismatch')).toBe('true');
    expect(screen.getByText(/Owl Hint/)).toBeTruthy();

    // Hint plays hint cue + pulls misplaced 'α' from slot 1 into slot 0
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('ui_hint_01');
    expect(screen.getByTestId('slots-view').textContent).toBe('α_');

    // Move slot 0 -> slot 1, then remove slot 1 by dragging out
    act(() => {
      lastDragParams?.onMoveSlotToSlot(0, 1);
    });
    expect(screen.getByTestId('slots-view').textContent).toBe('_α');
    act(() => {
      lastDragParams?.onRemoveFromSlot(1);
    });
    expect(screen.getByTestId('slots-view').textContent).toBe('__');

    // Clear resets slots and cancels drag
    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    expect(mockCancelDrag).toHaveBeenCalled();
    expect(mockClearFlights).toHaveBeenCalled();

    // Solve round 1 by dragging α then β -> speaks praise + word
    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '0-t0', letter: 'α' }, 0);
      lastDragParams?.onDropTileToSlot({ tileId: '0-t1', letter: 'β' }, 1);
    });
    expect(mockPlayGreekAudioSequence).toHaveBeenCalledWith(
      ['ui_bravo', 'word_ena'],
      expect.objectContaining({ initialDelayMs: 320 }),
    );
    expect(mockShowToast).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next Word (5s)' })).toBeTruthy();

    // Solved guards ignore drops/clear/hint
    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '0-t2', letter: 'γ' }, 0);
      lastDragParams?.onRemoveFromSlot(0);
      lastDragParams?.onMoveSlotToSlot(0, 1);
    });
    fireEvent.click(screen.getByRole('button', { name: 'clear' }));
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    expect(screen.getByTestId('slots-view').textContent).toBe('αβ');

    // Advance to round 2 via button
    fireEvent.click(screen.getByRole('button', { name: /Next Word/ }));
    expect(mockPlayGreekAudio).toHaveBeenCalledWith('word_dyo');

    // Solve round 2 first-try using hint + drop
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));
    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '1-t1', letter: 'β' }, 1);
    });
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
    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '0-t0', letter: 'α' }, 0);
      lastDragParams?.onDropTileToSlot({ tileId: '0-t1', letter: 'β' }, 1);
    });
    expect(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next Word' })).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Επόμενη Λέξη • Next Word' }));
    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '1-t0', letter: 'α' }, 0);
      lastDragParams?.onDropTileToSlot({ tileId: '1-t1', letter: 'β' }, 1);
    });
    fireEvent.click(screen.getByRole('button', { name: 'Δες Αστέρια • Finish' }));

    expect(screen.getByTestId('complete-card').textContent).toContain('souvenir:none');
    expect(screen.queryByRole('button', { name: 'next-level' })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'play-again' }));
    expect(screen.getByTestId('board')).toBeTruthy();
  });

  it('ignores drops and hints when all slots are in flight', () => {
    mockInFlightSlots = new Set([0, 1]);
    render(<GreekLetterBuilderGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);

    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '0-t0', letter: 'α' }, 0);
      lastDragParams?.onRemoveFromSlot(0);
    });
    fireEvent.click(screen.getByRole('button', { name: 'hint' }));

    expect(mockStartFlight).not.toHaveBeenCalled();
    expect(screen.getByTestId('slots-view').textContent).toBe('__');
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
        targetLetters: ['ω'],
        tiles: [{ tileId: 'only-x', letter: 'χ' }],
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

  it('requires tonos placement when requireTonos is enabled for second-band learners', () => {
    render(
      <GreekLetterBuilderGame
        words={[]}
        requireTonos
        onComplete={vi.fn<(r: MiniGameResult) => void>()}
      />,
    );

    act(() => {
      lastDragParams?.onDropTileToSlot({ tileId: '0-t0', letter: 'α' }, 0);
      lastDragParams?.onDropTileToSlot({ tileId: '0-t1', letter: 'β' }, 1);
    });

    // Enters awaitingTonos instead of solving immediately & speaks tonos prompt + word
    expect(screen.getByTestId('board').getAttribute('data-tonos')).toBe('true');
    expect(screen.getByText('Tap the stressed vowel')).toBeTruthy();
    expect(mockPlayGreekAudioSequence).toHaveBeenCalledWith(
      ['ui_tonos_prompt', 'word_ena'],
      { initialDelayMs: 320 },
    );

    // Wrong vowel tap plays retry + word sequence
    fireEvent.click(screen.getByRole('button', { name: 'slot-1' }));
    expect(mockPlayGreekAudioSequence).toHaveBeenCalledWith(['ui_prospathise_xana', 'word_ena']);

    // Correct vowel tap solves the round and speaks praise + word
    fireEvent.click(screen.getByRole('button', { name: 'slot-0' }));
    expect(mockPlayGreekAudioSequence).toHaveBeenCalledWith(
      ['ui_bravo', 'word_ena'],
      expect.objectContaining({ initialDelayMs: 0 }),
    );
    expect(screen.getByRole('button', { name: /Next Word/ })).toBeTruthy();
  });

  it('plays a streak cheer on a 3-word first-try streak', () => {
    mockBuildRounds.mockReturnValue([
      makeRound(0, 'word_ena', 'ένα', 'One'),
      makeRound(1, 'word_dyo', 'δύο', 'Two'),
      makeRound(2, 'word_ena', 'ένα', 'One'),
    ]);
    render(<GreekLetterBuilderGame words={[]} onComplete={vi.fn<(r: MiniGameResult) => void>()} />);

    for (let i = 0; i < 3; i += 1) {
      act(() => {
        lastDragParams?.onDropTileToSlot({ tileId: `${i}-t0`, letter: 'α' }, 0);
        lastDragParams?.onDropTileToSlot({ tileId: `${i}-t1`, letter: 'β' }, 1);
      });
      if (i < 2) {
        fireEvent.click(screen.getByRole('button', { name: /Next Word/ }));
      }
    }

    expect(mockPlayGreekAudioSequence).toHaveBeenLastCalledWith(
      ['ui_streak_01', 'word_ena'],
      expect.objectContaining({ initialDelayMs: 320 }),
    );
  });
});
