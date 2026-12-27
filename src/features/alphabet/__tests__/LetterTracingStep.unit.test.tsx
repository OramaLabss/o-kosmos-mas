// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { GreekLetterCurriculum } from '../../../core/greekAlphabetCurriculum';

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  Volume2: () => <span data-testid="icon-volume" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children, tone }: { children: React.ReactNode; tone?: string }) => (
    <span data-testid="myth-badge" data-tone={tone}>
      {children}
    </span>
  ),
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

vi.mock('../LetterDrawingCanvas', () => ({
  LetterDrawingCanvas: ({
    mode,
    completedReps,
    requiredReps,
    onRepPassed,
  }: {
    mode: string;
    completedReps: number;
    requiredReps: number;
    onRepPassed: (score: number) => void;
  }) => (
    <div data-testid="mock-canvas" data-mode={mode}>
      <span>
        {completedReps}/{requiredReps}
      </span>
      <button type="button" onClick={() => onRepPassed(0.95)}>
        Simulate Pass
      </button>
    </div>
  ),
}));

import { LetterTracingStep } from '../LetterTracingStep';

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

describe('LetterTracingStep', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders guided mode with audio button, canvas, and hides Next until requiredReps met', () => {
    const onPlayLetterAudio = vi.fn<(path: string) => void>();
    const onRepPassed = vi.fn<() => void>();
    const onNext = vi.fn<() => void>();

    render(
      <LetterTracingStep
        letter={alpha}
        mode="guided"
        completedReps={1}
        onRepPassed={onRepPassed}
        onPlayLetterAudio={onPlayLetterAudio}
        onNext={onNext}
      />,
    );

    expect(screen.getByTestId('myth-badge').getAttribute('data-tone')).toBe('cobalt');
    expect(screen.getByText(/Στάδιο 2\/5 • Γράψε με Οδηγό/)).toBeTruthy();
    expect(screen.getByText('1/3')).toBeTruthy();
    expect(screen.queryByRole('button', { name: /Draw Freehand/ })).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Άλφα' }));
    expect(onPlayLetterAudio).toHaveBeenCalledWith('/audio/el/letters/alpha-01.mp3');

    fireEvent.click(screen.getByRole('button', { name: 'Simulate Pass' }));
    expect(onRepPassed).toHaveBeenCalledTimes(1);
  });

  it('shows guided Next CTA once completedReps reaches requiredReps', () => {
    const onNext = vi.fn<() => void>();
    render(
      <LetterTracingStep
        letter={alpha}
        mode="guided"
        completedReps={3}
        onRepPassed={vi.fn<() => void>()}
        onPlayLetterAudio={vi.fn<(path: string) => void>()}
        onNext={onNext}
      />,
    );

    const nextBtn = screen.getByRole('button', { name: /Draw Freehand!/ });
    expect(nextBtn.getAttribute('data-variant')).toBe('olive');
    fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalledTimes(1);
  });

  it('renders freehand mode with upper letter audio label and Find the Words CTA when done', () => {
    const onNext = vi.fn<() => void>();
    const onPlayLetterAudio = vi.fn<(path: string) => void>();

    render(
      <LetterTracingStep
        letter={alpha}
        mode="freehand"
        completedReps={2}
        requiredReps={2}
        onRepPassed={vi.fn<() => void>()}
        onPlayLetterAudio={onPlayLetterAudio}
        onNext={onNext}
      />,
    );

    expect(screen.getByTestId('myth-badge').getAttribute('data-tone')).toBe('gold');
    expect(screen.getByText(/Στάδιο 3\/5 • Γράψε Μόνος σου/)).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Α' }));
    expect(onPlayLetterAudio).toHaveBeenCalledWith('/audio/el/letters/alpha-01.mp3');

    const nextBtn = screen.getByRole('button', { name: /Find the Words!/ });
    expect(nextBtn.getAttribute('data-variant')).toBe('gold');
    fireEvent.click(nextBtn);
    expect(onNext).toHaveBeenCalledTimes(1);
  });
});
