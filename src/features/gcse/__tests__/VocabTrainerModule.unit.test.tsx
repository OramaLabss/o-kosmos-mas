// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GcseTheme, GcseVocabItem } from '../../../core/gcseCurriculum';
import type { ModuleCompletionPayload, VocabQuestion } from '../gcseTypes';

const getVocabMock = vi.fn<(levelId: string, diff: string) => GcseVocabItem[]>();
const buildQuestionsMock = vi.fn<(items: GcseVocabItem[], seed: number) => VocabQuestion[]>();
const playSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <span />,
  ArrowRight: () => <span />,
  CheckCircle2: () => <span />,
  ClipboardCheck: () => <span />,
  Eye: () => <span />,
  Layers: () => <span />,
  XCircle: () => <span />,
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  GCSE_DIFFICULTY_ORDER: ['basic', 'advanced'],
  GCSE_DIFFICULTY_META: {
    basic: { labelEn: 'Basic', labelEl: 'Βασικό', shortBand: 'G1–3', gradeBand: 'G1–3', examTier: 'Foundation', colorClass: 'c-basic', activeClass: 'a-basic' },
    advanced: { labelEn: 'Advanced', labelEl: 'Προχωρημένο', shortBand: 'G6–7', gradeBand: 'G6–7', examTier: 'Higher', colorClass: 'c-adv', activeClass: 'a-adv' },
  },
  getGcseVocabForTheme: (levelId: string, diff: string) => getVocabMock(levelId, diff),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../../../utils/deterministicRandom', () => ({
  hashString: () => 42,
}));

vi.mock('../gcseQuestionBuilders', () => ({
  buildVocabQuestions: (items: GcseVocabItem[], seed: number) => buildQuestionsMock(items, seed),
}));

import { VocabTrainerModule } from '../VocabTrainerModule';

const theme: GcseTheme = {
  levelId: 'gcse-theme-1',
  themeNumber: 1,
  titleEl: 'Ταυτότητα',
  titleEn: 'Identity',
  subtopicsEn: 'Family & culture',
};

const items: GcseVocabItem[] = [
  { id: 'v1', themeId: 'gcse-theme-1', difficulty: 'basic', greek: 'σπίτι', english: 'house', exampleEl: 'Το σπίτι μου.', exampleEn: 'My house.' },
  { id: 'v2', themeId: 'gcse-theme-1', difficulty: 'advanced', greek: 'φιλία', english: 'friendship', exampleEl: 'Η φιλία είναι σημαντική.', exampleEn: 'Friendship is important.' },
];

const questions: VocabQuestion[] = [
  { item: items[0], direction: 'el-to-en', prompt: 'σπίτι', correctAnswer: 'house', options: ['house', 'car', 'dog'] },
  { item: items[1], direction: 'en-to-el', prompt: 'friendship', correctAnswer: 'φιλία', options: ['φιλία', 'βιβλίο', 'ήλιος'] },
];

describe('VocabTrainerModule', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
    getVocabMock.mockReset().mockReturnValue(items);
    buildQuestionsMock.mockReset().mockReturnValue(questions);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('completes quiz sprint with right/wrong feedback and handles difficulty filter + empty state', () => {
    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();
    render(<VocabTrainerModule theme={theme} onComplete={onComplete} />);

    expect(screen.getByText('Question 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('Translate Greek → English')).toBeInTheDocument();

    // Right answer on Q1
    fireEvent.click(screen.getByRole('button', { name: 'house' }));
    expect(playSfxMock).toHaveBeenLastCalledWith('sparkle');
    expect(screen.getByText(/Σωστά! • Correct/i)).toBeInTheDocument();
    expect(screen.getByText('«Το σπίτι μου.»')).toBeInTheDocument();

    // Clicking another option after lock is ignored
    fireEvent.click(screen.getByRole('button', { name: 'car' }));
    fireEvent.click(screen.getByRole('button', { name: /Next Question/i }));

    // Wrong answer on Q2
    expect(screen.getByText('Question 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('Translate English → Greek')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'βιβλίο' }));
    expect(playSfxMock).toHaveBeenLastCalledWith('owl');
    expect(screen.getByText(/Σωστή απάντηση: φιλία/i)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Finish Module/i }));
    expect(onComplete).toHaveBeenCalledWith({
      levelId: 'gcse-theme-1',
      correctCount: 1,
      totalCount: 2,
      gameMode: 'vocab_quiz_all',
      isHigher: false,
    });

    // Switch difficulty filter to empty state and back to All Levels
    getVocabMock.mockImplementation((_id, diff) => (diff === 'advanced' ? [] : items));
    buildQuestionsMock.mockImplementation((arr) => (arr.length === 0 ? [] : questions));
    fireEvent.click(screen.getByRole('button', { name: /Advanced/i }));
    expect(screen.getByText('No vocabulary items found for this filter.')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /All Levels/i }));
    expect(screen.getByText('Question 1 / 2')).toBeInTheDocument();
  });

  it('navigates flashcards, flips cards, and starts quiz sprint from flashcards', () => {
    render(<VocabTrainerModule theme={theme} onComplete={vi.fn<(p: ModuleCompletionPayload) => void>()} />);

    fireEvent.click(screen.getByRole('button', { name: 'Flashcards' }));
    expect(screen.getByText('Card 1 / 2')).toBeInTheDocument();
    expect(screen.getByText('σπίτι')).toBeInTheDocument();

    // Flip card
    fireEvent.click(screen.getByRole('button', { name: /Greek Term • Tap to Reveal/i }));
    expect(screen.getByText('English Meaning & Exam Context')).toBeInTheDocument();
    expect(screen.getByText('house')).toBeInTheDocument();

    // Prev wraps around to Card 2
    fireEvent.click(screen.getByRole('button', { name: 'Prev' }));
    expect(screen.getByText('Card 2 / 2')).toBeInTheDocument();
    expect(screen.getByText('φιλία')).toBeInTheDocument();

    // Next wraps around to Card 1
    fireEvent.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByText('Card 1 / 2')).toBeInTheDocument();

    // Start Quiz Sprint switches back to quiz mode
    fireEvent.click(screen.getByRole('button', { name: /Start Quiz Sprint/i }));
    expect(screen.getByText('Question 1 / 2')).toBeInTheDocument();

    // Header Quiz Sprint toggle button also switches from flashcards to quiz
    fireEvent.click(screen.getByRole('button', { name: 'Flashcards' }));
    fireEvent.click(screen.getByRole('button', { name: 'Quiz Sprint' }));
    expect(screen.getByText('Question 1 / 2')).toBeInTheDocument();
  });

  it('marks isHigher=true when completing an advanced-filtered quiz', () => {
    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();
    render(<VocabTrainerModule theme={theme} onComplete={onComplete} />);

    buildQuestionsMock.mockReturnValue([questions[1]]);
    fireEvent.click(screen.getByRole('button', { name: /Advanced/i }));
    fireEvent.click(screen.getByRole('button', { name: 'φιλία' }));
    fireEvent.click(screen.getByRole('button', { name: /Finish Module/i }));

    expect(onComplete).toHaveBeenCalledWith(
      expect.objectContaining({ gameMode: 'vocab_quiz_advanced', isHigher: true, correctCount: 1, totalCount: 1 }),
    );
  });
});
