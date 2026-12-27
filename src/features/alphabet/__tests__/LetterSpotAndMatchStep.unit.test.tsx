// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';

const mockPlayTactileSfx = vi.hoisted(() => vi.fn<(name: string) => void>());
const mockBuildLowercaseChoices = vi.hoisted(() =>
  vi.fn<(letter: GreekLetterCurriculum) => string[]>(),
);
const mockStripGreekAccents = vi.hoisted(() => vi.fn<(s: string) => string>());

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: React.ReactNode }) => <span>{children}</span>,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: mockPlayTactileSfx,
}));

vi.mock('../alphabetHelpers', () => ({
  buildLowercaseChoices: mockBuildLowercaseChoices,
  stripGreekAccents: mockStripGreekAccents,
}));

import { LetterSpotAndMatchStep } from '../LetterSpotAndMatchStep';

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
  targetWords: [],
  distractorWords: [],
  spotInWords: [
    { wordEl: 'ΓΑΤΑ', wordEn: 'Cat', emoji: '🐱' },
    { wordEl: 'ΜΆΜΑ', wordEn: 'Mum', emoji: '👩' },
  ],
};

describe('LetterSpotAndMatchStep', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    mockBuildLowercaseChoices.mockReturnValue(['α', 'β', 'γ']);
    mockStripGreekAccents.mockImplementation((s) =>
      s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''),
    );
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('guides user through spotting every target letter (ignoring accents & duplicates), handles wrong taps, and completes lowercase match', () => {
    const onComplete = vi.fn<() => void>();
    render(<LetterSpotAndMatchStep letter={alpha} onComplete={onComplete} />);

    expect(screen.getByText('Cat')).toBeTruthy();
    expect(screen.getByText('1/3')).toBeTruthy();

    // Tap wrong tile Γ, then wrong tile Τ before first timeout expires
    const gammaBtn = screen.getByRole('button', { name: 'Γ' });
    const tauBtn = screen.getByRole('button', { name: 'Τ' });
    fireEvent.click(gammaBtn);
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(screen.getByText(/Find the letter Α!/)).toBeTruthy();
    expect(gammaBtn.className).toContain('scale-95');

    act(() => {
      vi.advanceTimersByTime(200);
    });
    fireEvent.click(tauBtn);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(tauBtn.className).toContain('scale-95');
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(tauBtn.className).not.toContain('scale-95');

    // Tap both Α tiles (and duplicate click on first Α is ignored)
    const alphaButtons = screen.getAllByRole('button', { name: 'Α' });
    fireEvent.click(alphaButtons[0]);
    mockPlayTactileSfx.mockClear();
    fireEvent.click(alphaButtons[0]);
    expect(mockPlayTactileSfx).not.toHaveBeenCalled();

    fireEvent.click(alphaButtons[1]);
    act(() => {
      vi.advanceTimersByTime(700);
    });

    // Word 2 with accented Ά
    expect(screen.getByText('Mum')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Ά' }));
    fireEvent.click(screen.getByRole('button', { name: 'Α' }));
    act(() => {
      vi.advanceTimersByTime(700);
    });

    // Final lowercase match step
    expect(screen.getByText(/Match the uppercase letter to its lowercase twin/)).toBeTruthy();
    expect(screen.getByText('Τελικό • Final!')).toBeTruthy();

    // Wrong lowercase choice, then another wrong choice before timeout expires
    const wrongBtn = screen.getByRole('button', { name: 'β' });
    const wrongBtn2 = screen.getByRole('button', { name: 'γ' });
    fireEvent.click(wrongBtn);
    expect(mockPlayTactileSfx).toHaveBeenCalledWith('pop');
    expect(wrongBtn.className).toContain('scale-95');
    expect(onComplete).not.toHaveBeenCalled();

    act(() => {
      vi.advanceTimersByTime(200);
    });
    fireEvent.click(wrongBtn2);
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(wrongBtn2.className).toContain('scale-95');
    act(() => {
      vi.advanceTimersByTime(250);
    });
    expect(wrongBtn2.className).not.toContain('scale-95');

    // Correct lowercase choice
    fireEvent.click(screen.getByRole('button', { name: 'α' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('jumps straight to lowercase match when spotInWords is empty', () => {
    const onComplete = vi.fn<() => void>();
    render(<LetterSpotAndMatchStep letter={{ ...alpha, spotInWords: [] }} onComplete={onComplete} />);

    expect(screen.getByText('Βρες το μικρό γράμμα!')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'α' }));
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('clears pending advance timer on unmount', () => {
    const { unmount } = render(
      <LetterSpotAndMatchStep
        letter={{ ...alpha, spotInWords: [{ wordEl: 'ΝΑ', wordEn: 'There', emoji: '👉' }] }}
        onComplete={vi.fn<() => void>()}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'Α' }));
    unmount();

    act(() => {
      vi.advanceTimersByTime(1000);
    });
    expect(screen.queryByText('Βρες το μικρό γράμμα!')).toBeNull();
  });
});
