// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GcseExamLevelPack } from '../../../core/gcseCurriculum';
import type { ModuleCompletionPayload } from '../gcseTypes';

const playSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span />,
  Check: () => <span />,
  RotateCcw: () => <span />,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../../../utils/deterministicRandom', () => ({
  deterministicShuffle: <T,>(items: T[]) => [...items],
  hashString: () => 7,
}));

import { ExamSprintModule } from '../ExamSprintModule';

const samplePack: GcseExamLevelPack = {
  levelId: 'gcse-exam-higher',
  paperRef: 'Paper 3/4',
  gradeBand: 'G6–9',
  tierLabelEl: 'Ανώτερο Επίπεδο',
  tierLabelEn: 'Higher Tier',
  readingPassages: [
    {
      id: 'p1',
      titleEl: 'Διακοπές',
      titleEn: 'Holidays',
      passageEl: 'Ο Νίκος πήγε στην Κρήτη.',
      statements: [
        {
          id: 'st1',
          statementEn: 'Nikos went to Crete.',
          statementEl: 'Ο Νίκος πήγε στην Κρήτη.',
          answer: 'true',
          explanationEl: 'Αναφέρεται ρητά.',
          explanationEn: 'Explicitly stated.',
        },
        {
          id: 'st2',
          statementEn: 'He stayed for a month.',
          statementEl: 'Έμεινε έναν μήνα.',
          answer: 'not_mentioned',
          explanationEl: 'Δεν αναφέρεται η διάρκεια.',
          explanationEn: 'Duration is not stated.',
        },
      ],
    },
  ],
  translationTasks: [
    {
      id: 't1',
      englishPrompt: 'I love Greece',
      expectedGreek: 'Αγαπώ την Ελλάδα',
      correctTokens: ['Αγαπώ', 'την', 'Ελλάδα'],
      distractorTokens: ['το'],
      grammarHintEl: 'Θηλυκό άρθρο.',
      grammarHintEn: 'Feminine article.',
    },
    {
      id: 't2',
      englishPrompt: 'The sun shines',
      expectedGreek: 'Ο ήλιος λάμπει',
      correctTokens: ['Ο', 'ήλιος', 'λάμπει'],
      distractorTokens: ['Η'],
      grammarHintEl: 'Αρσενικό άρθρο.',
      grammarHintEn: 'Masculine article.',
    },
  ],
};

describe('ExamSprintModule', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('handles empty exam pack gracefully and finishes with 0/0', () => {
    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();
    render(
      <ExamSprintModule
        examPack={{ ...samplePack, levelId: 'gcse-exam-foundation', readingPassages: [], translationTasks: [] }}
        onComplete={onComplete}
      />,
    );

    expect(screen.getByText('No Tasks')).toBeInTheDocument();
    expect(screen.getByText('No exam questions available in this pack.')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Finish Exam Sprint' }));
    expect(onComplete).toHaveBeenCalledWith({
      levelId: 'gcse-exam-foundation',
      correctCount: 0,
      totalCount: 0,
      gameMode: 'gcse-exam-foundation',
      isHigher: false,
    });
  });

  it('runs Part A reading (right + wrong) and Part B translation (remove, clear, wrong, right) through completion', () => {
    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();
    render(<ExamSprintModule examPack={samplePack} onComplete={onComplete} />);

    // Reading 1: correct
    expect(screen.getByText(/Part A: Reading • 1\/4/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Σωστό/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('sparkle');
    expect(screen.getByText(/Examiner Mark Awarded/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next Statement/i }));

    // Reading 2: wrong
    expect(screen.getByText(/Part A: Reading • 2\/4/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Λάθος/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('owl');
    expect(screen.getByText(/Examiner Note/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Proceed to Part B: Translation/i }));

    // Translation 1: add tile -> remove tile -> add -> clear -> assemble correctly
    expect(screen.getByText(/Part B: Translation • 3\/4/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'το' }));
    fireEvent.click(screen.getAllByRole('button', { name: 'το' })[0]);
    expect(screen.getByText(/Tap Greek word tiles below/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Αγαπώ' }));
    fireEvent.click(screen.getByRole('button', { name: 'Clear' }));
    expect(screen.getByText(/Tap Greek word tiles below/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Αγαπώ' }));
    fireEvent.click(screen.getByRole('button', { name: 'την' }));
    fireEvent.click(screen.getByRole('button', { name: 'Ελλάδα' }));
    fireEvent.click(screen.getByRole('button', { name: /Check Translation/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('sparkle');
    expect(screen.getByText(/Full Marks/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next Translation/i }));

    // Translation 2: wrong order
    expect(screen.getByText(/Part B: Translation • 4\/4/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Η' }));
    fireEvent.click(screen.getByRole('button', { name: /Check Translation/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('owl');
    expect(screen.getByText(/Model Translation/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Finish Exam Sprint/i }));

    expect(onComplete).toHaveBeenCalledWith({
      levelId: 'gcse-exam-higher',
      correctCount: 2,
      totalCount: 4,
      gameMode: 'gcse-exam-higher',
      isHigher: true,
    });
  });
});
