// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { LetterBuilderRound, LetterTile } from '../../../../core/miniGamesEngine';
import type { ActiveLetterDrag } from '../useLetterDragAndDrop';

let mockShowPhoneticHints = false;
const mockToggleShowPhoneticHints = vi.fn<() => void>();

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    disabled,
    audioId,
  }: {
    children: ReactNode;
    onClick?: () => void;
    disabled?: boolean;
    audioId?: string;
  }) => (
    <button type="button" disabled={disabled} data-audio-id={audioId} onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../../core/miniGamesEngine', () => ({
  applyGreekTonos: (l: string) => (l === 'α' ? 'ά' : l),
  formatGreekWordWithArticle: (_id: string, wordEl: string) => wordEl,
  getGreekWordArticle: (id: string) => (id === 'word_gata' ? 'η' : null),
  getArticleBadgeClasses: () => 'border-terracotta/40 bg-rose-50 text-terracotta',
  isGreekVowel: (l: string) => 'αεηιουω'.includes(l),
}));

vi.mock('../../../../store/useLearningPrefsStore', () => ({
  useLearningPrefsStore: (
    selector: (s: {
      showPhoneticHints: boolean;
      toggleShowPhoneticHints: () => void;
    }) => unknown,
  ) =>
    selector({
      showPhoneticHints: mockShowPhoneticHints,
      toggleShowPhoneticHints: mockToggleShowPhoneticHints,
    }),
}));

vi.mock('../FireworksCelebrationOverlay', () => ({
  FireworksCelebrationOverlay: ({ active }: { active: boolean }) =>
    active ? <div data-testid="fireworks-overlay" /> : null,
}));

vi.mock('../MemoryCardVisual', () => ({
  MemoryCardVisual: ({ word }: { word: { wordEn: string } }) => (
    <div data-testid="memory-visual">{word.wordEn}</div>
  ),
}));

import {
  getSlotSizeClasses,
  getTileVariantClass,
  LetterBuilderBoard,
  LetterBuilderStatusBanner,
} from '../LetterBuilderBoard';

const baseTiles: LetterTile[] = [
  { tileId: 't0', letter: 'γ' },
  { tileId: 't1', letter: 'α' },
  { tileId: 't2', letter: 'τ' },
  { tileId: 't3', letter: 'α' },
];

const baseRound: LetterBuilderRound = {
  roundIndex: 0,
  word: {
    id: 'word_gata',
    wordEl: 'γάτα',
    wordEn: 'Cat',
    phonetic: 'GHA-ta',
    category: 'animals',
    audioUrlEl: '/audio/word_gata.mp3',
    imageUrl: null,
  },
  targetLetters: ['γ', 'α', 'τ', 'α'],
  tiles: baseTiles,
};

describe('LetterBuilderBoard helpers', () => {
  it('computes slot size classes across short, medium, and long word lengths', () => {
    expect(getSlotSizeClasses(4)).toContain('h-12 w-12');
    expect(getSlotSizeClasses(5)).toContain('h-12 w-12');
    expect(getSlotSizeClasses(6)).toContain('h-11 w-11');
    expect(getSlotSizeClasses(7)).toContain('h-11 w-11');
    expect(getSlotSizeClasses(8)).toContain('flex-1');
  });

  it('cycles tile variant classes modulo 3', () => {
    expect(getTileVariantClass(0)).toBe('myth-btn-cobalt');
    expect(getTileVariantClass(1)).toBe('myth-btn-gold');
    expect(getTileVariantClass(2)).toBe('myth-btn-white');
    expect(getTileVariantClass(3)).toBe('myth-btn-cobalt');
  });
});

describe('LetterBuilderBoard', () => {
  beforeEach(() => {
    mockShowPhoneticHints = false;
    mockToggleShowPhoneticHints.mockReset();
  });

  afterEach(() => {
    cleanup();
  });

  it('renders clue header, article badge, slots, phonetic toggle, and forwards pointer callbacks', () => {
    const onTilePointerDown = vi.fn<
      (
        e: React.PointerEvent<HTMLButtonElement>,
        tile: LetterTile,
        idx: number,
        variantClass: string,
      ) => void
    >();
    const onSlotPointerDown = vi.fn<
      (e: React.PointerEvent<HTMLButtonElement>, tile: LetterTile, slotIdx: number) => void
    >();
    const onClear = vi.fn<() => void>();
    const onHint = vi.fn<() => void>();
    const onRegisterSlotBoxRef = vi.fn<(el: HTMLDivElement | null) => void>();
    const onRegisterSlotRef = vi.fn<(slotIdx: number, el: HTMLButtonElement | null) => void>();
    const onRegisterTileRef = vi.fn<(tileId: string, el: HTMLButtonElement | null) => void>();

    const { rerender } = render(
      <LetterBuilderBoard
        round={baseRound}
        themeKey="all"
        levelLabelEn="Easy"
        slots={[baseTiles[0]!, null, null, null]}
        usedTileIds={new Set(['t0'])}
        inFlightSlotIndices={new Set([1])}
        hasActiveFlights
        activeDrag={null}
        roundSolved={false}
        roundMismatch={false}
        onTilePointerDown={onTilePointerDown}
        onSlotPointerDown={onSlotPointerDown}
        onClear={onClear}
        onHint={onHint}
        onRegisterSlotBoxRef={onRegisterSlotBoxRef}
        onRegisterSlotRef={onRegisterSlotRef}
        onRegisterTileRef={onRegisterTileRef}
      />,
    );

    expect(screen.getByTestId('memory-visual').textContent).toBe('Cat');
    expect(screen.getByText('Φτιάξε τη Λέξη • Easy')).toBeTruthy();
    expect(screen.getByTestId('word-article-badge').textContent).toBe('η');
    // Phonetics hidden by default; toggle calls store action
    expect(screen.queryByText('GHA-ta')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Show parent phonetic hint' }));
    expect(mockToggleShowPhoneticHints).toHaveBeenCalledTimes(1);

    mockShowPhoneticHints = true;
    rerender(
      <LetterBuilderBoard
        round={baseRound}
        themeKey="all"
        levelLabelEn="Easy"
        slots={[baseTiles[0]!, null, null, null]}
        usedTileIds={new Set(['t0'])}
        inFlightSlotIndices={new Set([1])}
        hasActiveFlights
        activeDrag={null}
        roundSolved={false}
        roundMismatch={false}
        onTilePointerDown={onTilePointerDown}
        onSlotPointerDown={onSlotPointerDown}
        onClear={onClear}
        onHint={onHint}
        onRegisterSlotBoxRef={onRegisterSlotBoxRef}
        onRegisterSlotRef={onRegisterSlotRef}
        onRegisterTileRef={onRegisterTileRef}
      />,
    );
    expect(screen.getByText('GHA-ta')).toBeTruthy();

    // Filled slot fires onSlotPointerDown
    fireEvent.pointerDown(
      screen.getByRole('button', { name: 'Slot 1: γ. Tap to hear, drag out to remove' }),
    );
    expect(onSlotPointerDown).toHaveBeenCalledTimes(1);

    // Incoming slot is disabled
    expect((screen.getByRole('button', { name: 'Slot 2: empty' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Slot 2: empty' }).className).toContain('bg-aegean-sky-soft');

    // Clear and Hint enabled
    fireEvent.click(screen.getByRole('button', { name: 'Καθάρισε • Clear' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Βοήθεια • Hint' }));
    expect(onHint).toHaveBeenCalledTimes(1);

    // Unused tile fires onTilePointerDown; used tile is disabled
    const tauTile = screen.getByRole('button', { name: 'Letter τ' });
    fireEvent.pointerDown(tauTile);
    expect(onTilePointerDown).toHaveBeenCalledTimes(1);
    expect((screen.getByRole('button', { name: 'Letter γ' }) as HTMLButtonElement).disabled).toBe(true);

    expect(onRegisterSlotBoxRef).toHaveBeenCalled();
    expect(onRegisterSlotRef).toHaveBeenCalled();
    expect(onRegisterTileRef).toHaveBeenCalled();
  });

  it('renders dragging ghost, drop zone highlight, mismatch styling, and solved state', () => {
    const draggingTile: ActiveLetterDrag = {
      source: 'tile',
      tile: baseTiles[2]!,
      tileIdx: 2,
      variantClass: 'myth-btn-white',
      pointerId: 1,
      startX: 100,
      startY: 200,
      currentX: 150,
      currentY: 120,
      width: 56,
      height: 56,
      isDragging: true,
      isOverDropZone: true,
      targetSlotIdx: 1,
    };

    const longRound: LetterBuilderRound = {
      ...baseRound,
      word: { ...baseRound.word, id: 'word_ena', phonetic: undefined },
      targetLetters: ['κ', 'α', 'ρ', 'π', 'ο', 'υ', 'ζ', 'ι'],
    };

    const { rerender } = render(
      <LetterBuilderBoard
        round={longRound}
        levelLabelEn="Hard"
        slots={[baseTiles[0]!, null, null, null, null, null, null, null]}
        usedTileIds={new Set()}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        activeDrag={draggingTile}
        roundSolved={false}
        roundMismatch
        onTilePointerDown={vi.fn<() => void>()}
        onSlotPointerDown={vi.fn<() => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotBoxRef={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<() => void>()}
        onRegisterTileRef={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryByTestId('word-article-badge')).toBeNull();
    expect(screen.getByTestId('dragging-letter-ghost').textContent).toBe('τ');
    expect(screen.getByTestId('letter-builder-drop-zone').className).toContain('bg-aegean-sky-soft/60');
    expect(screen.getByLabelText('Word letter slots').className).toContain('gap-1 sm:gap-2');
    expect(screen.getByLabelText('Word letter slots').className).toContain('myth-shake-x');
    // Slot 1 ('γ') does not match target letter 'κ' -> terracotta highlight
    expect(
      screen.getByRole('button', { name: 'Slot 1: γ. Tap to hear, drag out to remove' }).className,
    ).toContain('border-terracotta');

    // Matching slot on mismatch receives soft olive-green border
    rerender(
      <LetterBuilderBoard
        round={baseRound}
        levelLabelEn="Easy"
        slots={[baseTiles[0]!, baseTiles[2]!, null, null]}
        usedTileIds={new Set(['t0', 't2'])}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        activeDrag={null}
        roundSolved={false}
        roundMismatch
        mismatchCount={2}
        onTilePointerDown={vi.fn<() => void>()}
        onSlotPointerDown={vi.fn<() => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotBoxRef={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<() => void>()}
        onRegisterTileRef={vi.fn<() => void>()}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Slot 1: γ. Tap to hear, drag out to remove' }).className,
    ).toContain('border-olive-green');
    expect(
      screen.getByRole('button', { name: 'Slot 2: τ. Tap to hear, drag out to remove' }).className,
    ).toContain('border-terracotta');

    // Dragging slot outside highlights drop zone with terracotta border
    const draggingSlotOut: ActiveLetterDrag = {
      ...draggingTile,
      source: 'slot',
      tile: baseTiles[0]!,
      slotIdx: 0,
      isOverDropZone: false,
      targetSlotIdx: null,
    };

    rerender(
      <LetterBuilderBoard
        round={baseRound}
        levelLabelEn="Easy"
        slots={[baseTiles[0]!, null, null, null]}
        usedTileIds={new Set(['t0'])}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        activeDrag={draggingSlotOut}
        roundSolved={false}
        roundMismatch={false}
        onTilePointerDown={vi.fn<() => void>()}
        onSlotPointerDown={vi.fn<() => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotBoxRef={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<() => void>()}
        onRegisterTileRef={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByTestId('letter-builder-drop-zone').className).toContain('border-terracotta/60');

    // Solved state disables Listen, Clear, Hint, slots, and tiles
    rerender(
      <LetterBuilderBoard
        round={baseRound}
        levelLabelEn="Easy"
        slots={[...baseTiles]}
        usedTileIds={new Set()}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        activeDrag={null}
        roundSolved
        roundMismatch={false}
        onTilePointerDown={vi.fn<() => void>()}
        onSlotPointerDown={vi.fn<() => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotBoxRef={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<() => void>()}
        onRegisterTileRef={vi.fn<() => void>()}
      />,
    );

    // Solved state keeps Listen enabled, shows fireworks, and disables Clear, Hint, slots, and tiles
    expect((screen.getByRole('button', { name: 'Άκουσε • Listen' }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByTestId('fireworks-overlay')).toBeTruthy();
    expect((screen.getByRole('button', { name: 'Καθάρισε • Clear' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Βοήθεια • Hint' }) as HTMLButtonElement).disabled).toBe(true);
    expect(
      screen.getByRole('button', { name: 'Slot 1: γ. Tap to hear, drag out to remove' }).className,
    ).toContain('bg-olympus-gold');
  });

  it('disables Clear when all slots are empty and there are no active flights', () => {
    render(
      <LetterBuilderBoard
        round={baseRound}
        levelLabelEn="Easy"
        slots={[null, null, null, null]}
        usedTileIds={new Set()}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        activeDrag={null}
        roundSolved={false}
        roundMismatch={false}
        onTilePointerDown={vi.fn<() => void>()}
        onSlotPointerDown={vi.fn<() => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotBoxRef={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<() => void>()}
        onRegisterTileRef={vi.fn<() => void>()}
      />,
    );

    expect((screen.getByRole('button', { name: 'Καθάρισε • Clear' }) as HTMLButtonElement).disabled).toBe(true);
  });

  it('supports awaitingTonos vowel tapping and renders LetterBuilderStatusBanner states', () => {
    const onTonosTap = vi.fn<(idx: number) => void>();
    render(
      <>
        <LetterBuilderBoard
          round={baseRound}
          levelLabelEn="Easy"
          slots={[...baseTiles]}
          usedTileIds={new Set(['t0', 't1', 't2', 't3'])}
          inFlightSlotIndices={new Set()}
          hasActiveFlights={false}
          activeDrag={null}
          awaitingTonos
          tonosPlacedIdx={1}
          roundSolved={false}
          roundMismatch={false}
          onTilePointerDown={vi.fn<() => void>()}
          onSlotPointerDown={vi.fn<() => void>()}
          onTonosTap={onTonosTap}
          onClear={vi.fn<() => void>()}
          onHint={vi.fn<() => void>()}
          onRegisterSlotBoxRef={vi.fn<() => void>()}
          onRegisterSlotRef={vi.fn<() => void>()}
          onRegisterTileRef={vi.fn<() => void>()}
        />
        <LetterBuilderStatusBanner
          round={baseRound}
          roundSolved={false}
          awaitingTonos
          roundMismatch={false}
          isLastRound={false}
          autoAdvanceSeconds={null}
          onNextOrFinish={vi.fn<() => void>()}
        />
      </>,
    );

    expect(screen.getByText(/Tap the stressed vowel/i)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Place tonos on slot 2: α' }));
    expect(onTonosTap).toHaveBeenCalledWith(1);
    expect(screen.getByText('ά')).toBeTruthy();
  });
});
