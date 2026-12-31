// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlphabetWordCard, GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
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

import { LetterPhonicsStep } from '../LetterPhonicsStep';

const alpha: GreekLetterCurriculum = {
  id: 'alpha-01',
  index: 1,
  upper: 'Α',
  lower: 'α',
  nameEl: 'Άλφα',
  nameEn: 'Alpha',
  phoneticHint: '"ah" as in father',
  audioPath: '/audio/el/letters/alpha-01.mp3',
  guideStrokes: [],
  targetWords: [{ wordEl: 'Αλεπού', wordEn: 'Fox', emoji: '🦊', audioId: 'word_alepou' }],
  distractorWords: [],
  spotInWords: [],
};

describe('LetterPhonicsStep', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('plays letter audio with pulse animation, plays hero word audio, and advances on Start Tracing', () => {
    const onPlayLetterAudio = vi.fn<(path: string) => void>();
    const onPlayWordAudio = vi.fn<(word: AlphabetWordCard, fallback?: string) => void>();
    const onNext = vi.fn<() => void>();

    render(
      <LetterPhonicsStep
        letter={alpha}
        onPlayLetterAudio={onPlayLetterAudio}
        onPlayWordAudio={onPlayWordAudio}
        onNext={onNext}
      />,
    );

    const tile = screen.getByLabelText('Hear Greek letter Άλφα');
    expect(tile.className).not.toContain('scale-105');

    fireEvent.click(tile);
    expect(onPlayLetterAudio).toHaveBeenCalledWith('/audio/el/letters/alpha-01.mp3');
    expect(tile.className).toContain('scale-105');

    act(() => {
      vi.advanceTimersByTime(600);
    });
    expect(tile.className).not.toContain('scale-105');

    fireEvent.click(screen.getByRole('button', { name: /Fox/ }));
    expect(onPlayWordAudio).toHaveBeenCalledWith(alpha.targetWords[0], alpha.audioPath);

    fireEvent.click(screen.getByRole('button', { name: /Start Tracing/ }));
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('omits hero example word card when targetWords is empty', () => {
    render(
      <LetterPhonicsStep
        letter={{ ...alpha, targetWords: [] }}
        onPlayLetterAudio={vi.fn<(path: string) => void>()}
        onPlayWordAudio={vi.fn<(word: AlphabetWordCard, fallback?: string) => void>()}
        onNext={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText(/Sound: "ah" as in father/)).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Fox/ })).toBeNull();
  });
});
