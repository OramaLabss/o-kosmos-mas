// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlphabetWordCard, GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';
import type { HuntWordItem } from '../alphabetHelpers';

const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());
const mockBuildHuntCards = vi.hoisted(() => vi.fn<(letter: GreekLetterCurriculum) => HuntWordItem[]>());

vi.mock('lucide-react', () => ({
  Check: () => <span data-testid="icon-check" />,
  Mic: () => <span data-testid="icon-mic" />,
  Volume2: () => <span data-testid="icon-volume" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: React.ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: mockPlayTactileSfx,
}));

vi.mock('../alphabetHelpers', () => ({
  buildHuntCards: mockBuildHuntCards,
}));

import { LetterWordHuntStep } from '../LetterWordHuntStep';

const alpha: GreekLetterCurriculum = {
  id: 'alpha-01',
  index: 1,
  upper: 'Α',
  lower: 'α',
  nameEl: 'Άλφα',
  nameEn: 'Alpha',
  phoneticHint: '"ah"',
  audioPath: '/audio/el/letters/alpha-01.mp3',
  guideStrokes: [],
  targetWords: [
    { wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' },
    { wordEl: 'Άλογο', wordEn: 'Horse', emoji: '🐴', audioId: 'word_alogo' },
  ],
  distractorWords: [
    { wordEl: 'Γάτα', wordEn: 'Cat', emoji: '🐱', audioId: 'word_gata' },
  ],
  spotInWords: [],
};

describe('LetterWordHuntStep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockBuildHuntCards.mockReturnValue([
      { ...alpha.targetWords[0], isTarget: true },
      { ...alpha.targetWords[1], isTarget: true },
      { ...alpha.distractorWords[0], isTarget: false },
    ]);
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('shows hint and wiggle on distractor tap and handles rapid second distractor before timeout clears', () => {
    mockBuildHuntCards.mockReturnValue([
      { ...alpha.targetWords[0], isTarget: true },
      { ...alpha.distractorWords[0], isTarget: false },
      { wordEl: 'Μήλο', wordEn: 'Apple', emoji: '🍎', audioId: 'word_milo', isTarget: false },
    ]);

    render(
      <LetterWordHuntStep
        letter={alpha}
        onPlayWordAudio={vi.fn<(word: AlphabetWordCard, fallback?: string) => void>()}
        onComplete={vi.fn<() => void>()}
      />,
    );

    const catBtn = screen.getByRole('button', { name: /Cat/ });
    const appleBtn = screen.getByRole('button', { name: /Apple/ });
    fireEvent.click(catBtn);

    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(screen.getByText(/Cat doesn't start with Α!/)).toBeTruthy();
    expect(catBtn.className).toContain('scale-95');

    // Second distractor before first timeout clears exercises curr !== card.wordEl branch
    act(() => {
      vi.advanceTimersByTime(200);
    });
    fireEvent.click(appleBtn);
    expect(appleBtn.className).toContain('scale-95');

    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(appleBtn.className).toContain('scale-95');

    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(appleBtn.className).not.toContain('scale-95');
  });

  it('opens speak-aloud modal for target words, blocks background clicks, replays audio, and completes after all targets found', () => {
    const onPlayWordAudio = vi.fn<(word: AlphabetWordCard, fallback?: string) => void>();
    const onComplete = vi.fn<() => void>();

    render(
      <LetterWordHuntStep
        letter={alpha}
        onPlayWordAudio={onPlayWordAudio}
        onComplete={onComplete}
      />,
    );

    // Tap first target word
    fireEvent.click(screen.getByRole('button', { name: /Fox/ }));
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('sparkle');
    expect(onPlayWordAudio).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('dialog', { name: 'Listen and say the Greek word aloud' })).toBeTruthy();

    // Tapping another card while modal is open is ignored
    fireEvent.click(screen.getByRole('button', { name: /Horse/ }));
    expect(onPlayWordAudio).toHaveBeenCalledTimes(1);

    // Replay audio button inside dialog
    fireEvent.click(screen.getByRole('button', { name: /Replay Audio/ }));
    expect(onPlayWordAudio).toHaveBeenCalledTimes(2);

    // Confirm spoken word
    fireEvent.click(screen.getByRole('button', { name: /I said it!/ }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('1/3 ✓')).toBeTruthy();

    // Tapping already-found word replays its audio instead of reopening modal
    fireEvent.click(screen.getByRole('button', { name: /Fox/ }));
    expect(onPlayWordAudio).toHaveBeenCalledTimes(3);
    expect(screen.queryByRole('dialog')).toBeNull();

    // Complete second target word
    fireEvent.click(screen.getByRole('button', { name: /Horse/ }));
    fireEvent.click(screen.getByRole('button', { name: /I said it!/ }));
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('clears pending completion timer on unmount', () => {
    const onComplete = vi.fn<() => void>();
    const { unmount } = render(
      <LetterWordHuntStep
        letter={{ ...alpha, targetWords: [alpha.targetWords[0]] }}
        onPlayWordAudio={vi.fn<(word: AlphabetWordCard, fallback?: string) => void>()}
        onComplete={onComplete}
      />,
    );

    mockBuildHuntCards.mockReturnValue([{ ...alpha.targetWords[0], isTarget: true }]);
    fireEvent.click(screen.getByRole('button', { name: /Fox/ }));
    fireEvent.click(screen.getByRole('button', { name: /I said it!/ }));
    unmount();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(onComplete).not.toHaveBeenCalled();
  });
});
