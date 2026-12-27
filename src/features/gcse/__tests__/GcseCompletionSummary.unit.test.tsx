// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const estimateBandMock = vi.fn<(pct: number, isHigher: boolean) => { gradeLabel: string; feedbackEl: string; feedbackEn: string }>();
const playSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span />,
  Award: () => <span />,
  RotateCcw: () => <span />,
  Sparkles: () => <span />,
  Star: ({ className }: { className?: string }) => <span data-testid="star" className={className} />,
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  estimateGcseBand: (pct: number, isHigher: boolean) => estimateBandMock(pct, isHigher),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

import { GcseCompletionSummary } from '../GcseCompletionSummary';

describe('GcseCompletionSummary', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
    estimateBandMock.mockReset().mockReturnValue({
      gradeLabel: 'Grade 8–9',
      feedbackEl: 'Εξαιρετική επίδοση!',
      feedbackEn: 'Outstanding work!',
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders band, stars, replay, next module, and hub actions with SFX', () => {
    const onReplay = vi.fn<() => void>();
    const onNextModule = vi.fn<(id: string) => void>();
    const onBackToHub = vi.fn<() => void>();

    render(
      <GcseCompletionSummary
        completionState={{
          levelId: 'gcse-theme-1',
          correctCount: 9,
          totalCount: 10,
          accuracyPct: 90,
          stars: 2,
          isHigher: true,
        }}
        nextDueLevelId="gcse-theme-2"
        onReplay={onReplay}
        onNextModule={onNextModule}
        onBackToHub={onBackToHub}
      />,
    );

    expect(estimateBandMock).toHaveBeenCalledWith(90, true);
    expect(screen.getByText('90% Accuracy (9/10)')).toBeInTheDocument();
    expect(screen.getByText('Estimated Band: Grade 8–9')).toBeInTheDocument();
    expect(screen.getByText('Εξαιρετική επίδοση!')).toBeInTheDocument();
    expect(screen.getAllByTestId('star')).toHaveLength(3);
    expect(screen.getAllByTestId('star')[0].className).toContain('fill-amber-400');
    expect(screen.getAllByTestId('star')[2].className).toContain('text-slate-600');

    fireEvent.click(screen.getByRole('button', { name: /Replay Module/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('pop');
    expect(onReplay).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: /Next Module/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('sparkle');
    expect(onNextModule).toHaveBeenCalledWith('gcse-theme-2');

    fireEvent.click(screen.getByRole('button', { name: /GCSE Study Hub/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('pop');
    expect(onBackToHub).toHaveBeenCalledTimes(1);
  });

  it('hides Next Module button when nextDueLevelId is null', () => {
    render(
      <GcseCompletionSummary
        completionState={{
          levelId: 'gcse-exam-higher',
          correctCount: 5,
          totalCount: 10,
          accuracyPct: 50,
          stars: 1,
          isHigher: false,
        }}
        nextDueLevelId={null}
        onReplay={vi.fn<() => void>()}
        onNextModule={vi.fn<(id: string) => void>()}
        onBackToHub={vi.fn<() => void>()}
      />,
    );

    expect(screen.queryByRole('button', { name: /Next Module/i })).not.toBeInTheDocument();
  });
});
