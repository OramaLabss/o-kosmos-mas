// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ModuleCompletionPayload } from '../gcseTypes';

const getThemeMock = vi.fn<(id: string) => { levelId: string } | undefined>();
const getVerbMock = vi.fn<(id: string) => { levelId: string } | undefined>();
const getExamMock = vi.fn<(id: string) => { levelId: string } | undefined>();

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span />,
  Lock: () => <span data-testid="lock-icon" />,
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  getGcseThemeByLevelId: (id: string) => getThemeMock(id),
  getGcseVerbTenseByLevelId: (id: string) => getVerbMock(id),
  getGcseExamPackByLevelId: (id: string) => getExamMock(id),
}));

vi.mock('../VocabTrainerModule', () => ({
  VocabTrainerModule: (p: { theme: { levelId: string }; onComplete: (x: ModuleCompletionPayload) => void }) => (
    <div data-testid="vocab-mod" data-id={p.theme.levelId}>
      <button type="button" onClick={() => p.onComplete({ levelId: p.theme.levelId, correctCount: 1, totalCount: 1, gameMode: 'v' })}>
        complete-vocab
      </button>
    </div>
  ),
}));

vi.mock('../VerbTrainerModule', () => ({
  VerbTrainerModule: (p: { tenseMeta: { levelId: string } }) => (
    <div data-testid="verb-mod" data-id={p.tenseMeta.levelId} />
  ),
}));

vi.mock('../ExamSprintModule', () => ({
  ExamSprintModule: (p: { examPack: { levelId: string } }) => (
    <div data-testid="exam-mod" data-id={p.examPack.levelId} />
  ),
}));

import { GcseActiveModule } from '../GcseActiveModule';

describe('GcseActiveModule', () => {
  beforeEach(() => {
    getThemeMock.mockReset().mockReturnValue(undefined);
    getVerbMock.mockReset().mockReturnValue(undefined);
    getExamMock.mockReset().mockReturnValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders locked guard when module exists but is not unlocked', () => {
    getThemeMock.mockReturnValue({ levelId: 'gcse-theme-1' });
    const onBack = vi.fn<() => void>();

    render(
      <GcseActiveModule
        levelId="gcse-theme-1"
        replayNonce={0}
        isModuleUnlocked={() => false}
        onComplete={vi.fn<(p: ModuleCompletionPayload) => void>()}
        onBackToHub={onBack}
      />,
    );

    expect(screen.getByText('Scheduled by Your Teacher')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to GCSE Hub/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });

  it('routes to VocabTrainerModule, VerbTrainerModule, and ExamSprintModule', () => {
    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();

    getThemeMock.mockReturnValueOnce({ levelId: 'gcse-theme-1' });
    const r1 = render(
      <GcseActiveModule
        levelId="gcse-theme-1"
        replayNonce={1}
        isModuleUnlocked={() => true}
        onComplete={onComplete}
        onBackToHub={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByTestId('vocab-mod')).toHaveAttribute('data-id', 'gcse-theme-1');
    fireEvent.click(screen.getByText('complete-vocab'));
    expect(onComplete).toHaveBeenCalledWith({ levelId: 'gcse-theme-1', correctCount: 1, totalCount: 1, gameMode: 'v' });
    r1.unmount();

    getVerbMock.mockReturnValueOnce({ levelId: 'gcse-verbs-past' });
    const r2 = render(
      <GcseActiveModule
        levelId="gcse-verbs-past"
        replayNonce={1}
        isModuleUnlocked={() => true}
        onComplete={onComplete}
        onBackToHub={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByTestId('verb-mod')).toHaveAttribute('data-id', 'gcse-verbs-past');
    r2.unmount();

    getExamMock.mockReturnValueOnce({ levelId: 'gcse-exam-higher' });
    render(
      <GcseActiveModule
        levelId="gcse-exam-higher"
        replayNonce={1}
        isModuleUnlocked={() => true}
        onComplete={onComplete}
        onBackToHub={vi.fn<() => void>()}
      />,
    );
    expect(screen.getByTestId('exam-mod')).toHaveAttribute('data-id', 'gcse-exam-higher');
  });

  it('renders not-found fallback when levelId matches no module', () => {
    const onBack = vi.fn<() => void>();
    render(
      <GcseActiveModule
        levelId="unknown"
        replayNonce={0}
        isModuleUnlocked={() => false}
        onComplete={vi.fn<(p: ModuleCompletionPayload) => void>()}
        onBackToHub={onBack}
      />,
    );

    expect(screen.getByText('GCSE module not found')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Return to GCSE Hub/i }));
    expect(onBack).toHaveBeenCalledTimes(1);
  });
});
