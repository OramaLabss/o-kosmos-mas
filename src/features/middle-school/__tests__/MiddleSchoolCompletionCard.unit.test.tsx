// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { CurriculumLevel } from '../../../core/types';

const playTactileSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  RotateCcw: () => <span data-testid="icon-replay" />,
  Star: ({ className }: { className?: string }) => (
    <span data-testid="icon-star" data-class={className ?? ''} />
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
  }: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playTactileSfxMock(sfx),
}));

import { MiddleSchoolCompletionCard } from '../MiddleSchoolCompletionCard';

const activeLevel = {
  id: 'ms-1',
  title: 'Articles & Gender 1',
  titleEl: 'Άρθρα & Γένη 1',
} as CurriculumLevel;

const nextLevel = {
  id: 'ms-2',
  title: 'Sentence Builder 1',
  titleEl: 'Προτάσεις 1',
} as CurriculumLevel;

describe('MiddleSchoolCompletionCard', () => {
  beforeEach(() => {
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders child name, stars, accuracy, Next Due Activity CTA, Replay, and Hub return link', () => {
    const onReplay = vi.fn<() => void>();
    const onNavigate = vi.fn<(path: string) => void>();

    render(
      <MiddleSchoolCompletionCard
        childDisplayName="Eleni"
        activeLevel={activeLevel}
        earnedStars={2}
        correctFirstTry={4}
        totalQuestions={6}
        nextDueLevelAfterCurrent={nextLevel}
        onReplay={onReplay}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText(/Μπράβο, Eleni!/i)).toBeInTheDocument();
    expect(screen.getByText('4/6')).toBeInTheDocument();
    expect(screen.getByText('+2 ★')).toBeInTheDocument();

    const stars = screen.getAllByTestId('icon-star');
    expect(stars).toHaveLength(3);
    expect(stars[0].getAttribute('data-class')).toContain('fill-olympus-gold');
    expect(stars[1].getAttribute('data-class')).toContain('fill-olympus-gold');
    expect(stars[2].getAttribute('data-class')).toContain('text-slate-200');

    fireEvent.click(screen.getByRole('button', { name: /Next Due Activity/i }));
    expect(onNavigate).toHaveBeenCalledWith('/kid/middle-school/ms-2');

    fireEvent.click(screen.getByRole('button', { name: /Replay/i }));
    expect(onReplay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Back to Middle School Hub/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onNavigate).toHaveBeenCalledWith('/kid/middle-school');
  });

  it('falls back to default hero greeting when childDisplayName is empty/undefined and hides Next CTA when null', () => {
    render(
      <MiddleSchoolCompletionCard
        childDisplayName={undefined}
        activeLevel={activeLevel}
        earnedStars={3}
        correctFirstTry={6}
        totalQuestions={6}
        nextDueLevelAfterCurrent={null}
        onReplay={vi.fn<() => void>()}
        onNavigate={vi.fn<(path: string) => void>()}
      />,
    );

    expect(screen.getByText(/Μπράβο, Ήρωα!/i)).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Next Due Activity/i })).not.toBeInTheDocument();
  });
});
