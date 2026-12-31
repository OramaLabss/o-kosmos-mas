// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { LetterBuilderRound, LetterTile } from '../../../../core/miniGamesEngine';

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

vi.mock('../MemoryCardVisual', () => ({
  MemoryCardVisual: ({ word }: { word: { wordEn: string } }) => (
    <div data-testid="memory-visual">{word.wordEn}</div>
  ),
}));

import {
  getSlotSizeClasses,
  getTileVariantClass,
  LetterBuilderBoard,
} from '../LetterBuilderBoard';

const baseTiles: LetterTile[] = [
  { tileId: 't0', letter: 'Γ' },
  { tileId: 't1', letter: 'Α' },
  { tileId: 't2', letter: 'Τ' },
  { tileId: 't3', letter: 'Α' },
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
  targetLetters: ['Γ', 'Α', 'Τ', 'Α'],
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
  afterEach(() => {
    cleanup();
  });

  it('renders clue header, slots, action buttons, and letter tiles and forwards callbacks', () => {
    const onTileTap = vi.fn<(tile: LetterTile, idx: number) => void>();
    const onSlotTap = vi.fn<(slotIdx: number) => void>();
    const onClear = vi.fn<() => void>();
    const onHint = vi.fn<() => void>();
    const onRegisterSlotRef = vi.fn<(slotIdx: number, el: HTMLButtonElement | null) => void>();
    const onRegisterTileRef = vi.fn<(tileId: string, el: HTMLButtonElement | null) => void>();

    render(
      <LetterBuilderBoard
        round={baseRound}
        themeKey="all"
        levelLabelEn="Easy"
        slots={[baseTiles[0]!, null, null, null]}
        usedTileIds={new Set(['t0'])}
        inFlightSlotIndices={new Set([1])}
        hasActiveFlights
        roundSolved={false}
        roundMismatch={false}
        onTileTap={onTileTap}
        onSlotTap={onSlotTap}
        onClear={onClear}
        onHint={onHint}
        onRegisterSlotRef={onRegisterSlotRef}
        onRegisterTileRef={onRegisterTileRef}
      />,
    );

    expect(screen.getByTestId('memory-visual').textContent).toBe('Cat');
    expect(screen.getByText('Φτιάξε τη Λέξη • Easy')).toBeTruthy();
    expect(screen.getByText('GHA-ta')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Άκουσε • Listen' }).getAttribute('data-audio-id')).toBe(
      'word_gata',
    );

    // Filled slot can be tapped to remove
    fireEvent.click(screen.getByRole('button', { name: 'Slot 1: Γ. Tap to remove' }));
    expect(onSlotTap).toHaveBeenCalledWith(0);

    // Incoming slot and empty slots are disabled
    expect((screen.getByRole('button', { name: 'Slot 2: empty' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Slot 2: empty' }).className).toContain('bg-aegean-sky-soft');

    // Clear and Hint enabled
    fireEvent.click(screen.getByRole('button', { name: 'Καθάρισε • Clear' }));
    expect(onClear).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Βοήθεια • Hint' }));
    expect(onHint).toHaveBeenCalledTimes(1);

    // Unused tile fires onTileTap; used tile is disabled
    const tauTile = screen.getByRole('button', { name: 'Letter Τ' });
    fireEvent.click(tauTile);
    expect(onTileTap).toHaveBeenCalledWith(baseTiles[2], 2);
    expect((screen.getByRole('button', { name: 'Letter Γ' }) as HTMLButtonElement).disabled).toBe(true);

    expect(onRegisterSlotRef).toHaveBeenCalled();
    expect(onRegisterTileRef).toHaveBeenCalled();
  });

  it('handles mismatch styling, long word gap, and solved/no-phonetic states', () => {
    const longRound: LetterBuilderRound = {
      ...baseRound,
      word: { ...baseRound.word, phonetic: undefined },
      targetLetters: ['Κ', 'Α', 'Ρ', 'Π', 'Ο', 'Υ', 'Ζ', 'Ι'],
    };

    const { rerender } = render(
      <LetterBuilderBoard
        round={longRound}
        levelLabelEn="Hard"
        slots={[baseTiles[0]!, null, null, null, null, null, null, null]}
        usedTileIds={new Set()}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        roundSolved={false}
        roundMismatch
        onTileTap={vi.fn<(tile: LetterTile, idx: number) => void>()}
        onSlotTap={vi.fn<(slotIdx: number) => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<(slotIdx: number, el: HTMLButtonElement | null) => void>()}
        onRegisterTileRef={vi.fn<(tileId: string, el: HTMLButtonElement | null) => void>()}
      />,
    );

    expect(screen.queryByText(/Ήχος • Sound/)).toBeNull();
    expect(screen.getByLabelText('Word letter slots').className).toContain('gap-1 sm:gap-2');
    expect(screen.getByRole('button', { name: 'Slot 1: Γ. Tap to remove' }).className).toContain(
      'border-terracotta',
    );

    // Solved state disables Listen, Clear, Hint, slots, and tiles
    rerender(
      <LetterBuilderBoard
        round={baseRound}
        levelLabelEn="Easy"
        slots={[...baseTiles]}
        usedTileIds={new Set()}
        inFlightSlotIndices={new Set()}
        hasActiveFlights={false}
        roundSolved
        roundMismatch={false}
        onTileTap={vi.fn<(tile: LetterTile, idx: number) => void>()}
        onSlotTap={vi.fn<(slotIdx: number) => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<(slotIdx: number, el: HTMLButtonElement | null) => void>()}
        onRegisterTileRef={vi.fn<(tileId: string, el: HTMLButtonElement | null) => void>()}
      />,
    );

    expect((screen.getByRole('button', { name: 'Άκουσε • Listen' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Καθάρισε • Clear' }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole('button', { name: 'Βοήθεια • Hint' }) as HTMLButtonElement).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Slot 1: Γ. Tap to remove' }).className).toContain(
      'bg-olympus-gold',
    );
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
        roundSolved={false}
        roundMismatch={false}
        onTileTap={vi.fn<(tile: LetterTile, idx: number) => void>()}
        onSlotTap={vi.fn<(slotIdx: number) => void>()}
        onClear={vi.fn<() => void>()}
        onHint={vi.fn<() => void>()}
        onRegisterSlotRef={vi.fn<(slotIdx: number, el: HTMLButtonElement | null) => void>()}
        onRegisterTileRef={vi.fn<(tileId: string, el: HTMLButtonElement | null) => void>()}
      />,
    );

    expect((screen.getByRole('button', { name: 'Καθάρισε • Clear' }) as HTMLButtonElement).disabled).toBe(true);
  });
});
