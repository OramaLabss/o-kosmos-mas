// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  Sparkles: () => <span data-testid="icon-sparkles" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    variant,
  }: {
    children: React.ReactNode;
    onClick?: () => void;
    variant?: string;
  }) => (
    <button type="button" data-variant={variant} onClick={onClick}>
      {children}
    </button>
  ),
}));

import { LetterCompletionCard } from '../LetterCompletionCard';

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
  spotInWords: [],
};

const beta: GreekLetterCurriculum = {
  ...alpha,
  id: 'alpha-02',
  index: 2,
  upper: 'Β',
  lower: 'β',
  nameEl: 'Βήτα',
  nameEn: 'Beta',
};

describe('LetterCompletionCard', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders celebration copy and Play Next CTA when nextLetter is provided', () => {
    const onPlayNext = vi.fn<(id: string) => void>();
    const onBackToHub = vi.fn<() => void>();

    render(
      <LetterCompletionCard
        letter={alpha}
        childName="Νίκος"
        nextLetter={beta}
        onPlayNext={onPlayNext}
        onBackToHub={onBackToHub}
      />,
    );

    expect(screen.getByText(/\+3 ★ Αστέρια!/)).toBeTruthy();
    expect(screen.getByText('Α α')).toBeTruthy();
    expect(screen.getByText(/Μπράβο, Νίκος!/)).toBeTruthy();
    expect(screen.getByText(/mastered Άλφα \(Alpha\)!/)).toBeTruthy();

    const nextBtn = screen.getByRole('button', { name: /Επόμενο: Β β/ });
    expect(nextBtn.getAttribute('data-variant')).toBe('gold');
    fireEvent.click(nextBtn);
    expect(onPlayNext).toHaveBeenCalledWith('alpha-02');

    const backBtn = screen.getByRole('button', { name: /Back to Alphabet Hub/ });
    expect(backBtn.getAttribute('data-variant')).toBe('white');
    fireEvent.click(backBtn);
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });

  it('hides Play Next button and promotes Back to Alphabet Hub to cobalt when nextLetter is null', () => {
    const onBackToHub = vi.fn<() => void>();

    render(
      <LetterCompletionCard
        letter={alpha}
        childName="Ελένη"
        nextLetter={null}
        onPlayNext={vi.fn<(id: string) => void>()}
        onBackToHub={onBackToHub}
      />,
    );

    expect(screen.queryByRole('button', { name: /Επόμενο:/ })).toBeNull();
    const backBtn = screen.getByRole('button', { name: /Back to Alphabet Hub/ });
    expect(backBtn.getAttribute('data-variant')).toBe('cobalt');
    fireEvent.click(backBtn);
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });
});
