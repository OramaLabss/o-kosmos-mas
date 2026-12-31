// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MsSentenceItem } from '../../../core/middleSchoolCurriculum';

const playSfxMock = vi.fn<(sfx: string) => void>();
const shuffleTilesMock = vi.fn<(item: MsSentenceItem) => { tileId: string; token: string }[]>();

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span />,
  Check: () => <span />,
  Lightbulb: () => <span />,
  RotateCcw: () => <span />,
  Undo2: () => <span />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    disabled,
  }: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../middleSchoolHelpers', () => ({
  buildShuffledSentenceTiles: (item: MsSentenceItem) => shuffleTilesMock(item),
  normalizeGreekText: (v: string) => v.trim().toLowerCase(),
}));

import { SentencesGameModule } from '../SentencesGameModule';

const sampleItem: MsSentenceItem = {
  id: 'sent-1',
  levelId: 'ms-sent-1',
  english: 'The cat sleeps',
  tokensEl: ['Η', 'γάτα', 'κοιμάται'],
  emoji: '🐱',
  grammarTipEn: 'Subject comes before the verb.',
};

describe('SentencesGameModule', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
    shuffleTilesMock.mockReset().mockReturnValue([
      { tileId: 't2', token: 'γάτα' },
      { tileId: 't1', token: 'Η' },
      { tileId: 't3', token: 'κοιμάται' },
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('supports placing, removing, undoing, clearing tiles, wrong check, recovery, and completion', () => {
    const onCorrect = vi.fn<() => void>();
    const onWrong = vi.fn<() => void>();
    const onAdvance = vi.fn<() => void>();

    render(
      <SentencesGameModule
        item={sampleItem}
        isLastQuestion={false}
        onCorrectAnswer={onCorrect}
        onWrongAnswer={onWrong}
        onAdvance={onAdvance}
      />,
    );

    expect(screen.getByText('The cat sleeps')).toBeInTheDocument();
    expect(screen.getByText('Subject comes before the verb.')).toBeInTheDocument();

    const checkBtn = screen.getByRole('button', { name: /Έλεγχος • Check/i });
    expect(checkBtn).toBeDisabled();

    // Place in wrong order: γάτα, Η, κοιμάται
    fireEvent.click(screen.getByRole('button', { name: 'γάτα' }));
    fireEvent.click(screen.getByRole('button', { name: 'Η' }));
    fireEvent.click(screen.getByRole('button', { name: 'κοιμάται' }));
    expect(checkBtn).not.toBeDisabled();

    fireEvent.click(checkBtn);
    expect(onWrong).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Almost! Check the word order/i)).toBeInTheDocument();

    // Remove placed tile from drop zone clears wrong status
    fireEvent.click(screen.getAllByRole('button', { name: 'γάτα' })[0]);
    expect(screen.queryByText(/Almost! Check the word order/i)).not.toBeInTheDocument();

    // Add wrong order again, test Undo and Clear while in wrong state
    fireEvent.click(screen.getByRole('button', { name: 'γάτα' }));
    fireEvent.click(checkBtn);
    fireEvent.click(screen.getByRole('button', { name: 'Undo' }));
    expect(screen.queryByText(/Almost! Check the word order/i)).not.toBeInTheDocument();

    // Put wrong 3rd tile back, check, remove one tile, then add tile while wrong (after re-check)
    fireEvent.click(screen.getByRole('button', { name: 'γάτα' }));
    fireEvent.click(checkBtn);
    expect(screen.getByText(/Almost! Check the word order/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Tap word tiles below in order/i)).toBeInTheDocument();

    // Check while wrong with a fresh tile click is guarded when check is disabled; place all 3 in wrong order then clear
    fireEvent.click(screen.getByRole('button', { name: 'Η' }));
    fireEvent.click(screen.getByRole('button', { name: 'κοιμάται' }));
    fireEvent.click(screen.getByRole('button', { name: 'γάτα' }));
    fireEvent.click(checkBtn);
    expect(screen.getByText(/Almost! Check the word order/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Tap word tiles below in order/i)).toBeInTheDocument();

    // Place in correct order: Η, γάτα, κοιμάται
    fireEvent.click(screen.getByRole('button', { name: 'Η' }));
    fireEvent.click(screen.getByRole('button', { name: 'γάτα' }));
    fireEvent.click(screen.getByRole('button', { name: 'κοιμάται' }));
    fireEvent.click(checkBtn);

    expect(playSfxMock).toHaveBeenLastCalledWith('sparkle');
    expect(onCorrect).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Τέλεια! «Η γάτα κοιμάται» ✓/)).toBeInTheDocument();

    // Removing a placed tile after correct status is ignored
    fireEvent.click(screen.getAllByRole('button', { name: 'Η' })[0]);
    expect(screen.getByText(/Τέλεια! «Η γάτα κοιμάται» ✓/)).toBeInTheDocument();

    // Advance
    fireEvent.click(screen.getByRole('button', { name: /Επόμενη Πρόταση • Next/i }));
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });

  it('displays Finish CTA when isLastQuestion is true', () => {
    render(
      <SentencesGameModule
        item={sampleItem}
        isLastQuestion={true}
        onCorrectAnswer={vi.fn<() => void>()}
        onWrongAnswer={vi.fn<() => void>()}
        onAdvance={vi.fn<() => void>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Η' }));
    fireEvent.click(screen.getByRole('button', { name: 'γάτα' }));
    fireEvent.click(screen.getByRole('button', { name: 'κοιμάται' }));
    fireEvent.click(screen.getByRole('button', { name: /Έλεγχος • Check/i }));
    expect(screen.getByRole('button', { name: /Ολοκλήρωση • Finish/i })).toBeInTheDocument();
  });
});
