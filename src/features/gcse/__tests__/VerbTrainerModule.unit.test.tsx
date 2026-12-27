// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GcseVerbEntry, GcseVerbTenseMeta } from '../../../core/gcseCurriculum';
import type { ModuleCompletionPayload, VerbDrillQuestion } from '../gcseTypes';

const buildDrillMock = vi.fn<(t: GcseVerbTenseMeta, seed: number) => VerbDrillQuestion[]>();
const playSfxMock = vi.fn<(sfx: string) => void>();

const { mockPronouns, mockVerbs } = vi.hoisted(() => ({
  mockPronouns: [
    { key: 'ego', greek: 'εγώ', english: 'I' },
    { key: 'esy', greek: 'εσύ', english: 'you' },
  ],
  mockVerbs: [
    {
      id: 'v1',
      greek: 'γράφω',
      english: 'to write',
      grammarTipEl: 'tip-el-1',
      grammarTipEn: 'tip-en-1',
      conjugations: {
        present: { ego: 'γράφω', esy: 'γράφεις' },
        past: { ego: 'έγραψα', esy: 'έγραψες' },
        future: { ego: 'θα γράψω', esy: 'θα γράψεις' },
      },
    },
    {
      id: 'v2',
      greek: 'διαβάζω',
      english: 'to read',
      grammarTipEl: 'tip-el-2',
      grammarTipEn: 'tip-en-2',
      conjugations: {
        present: { ego: 'διαβάζω', esy: 'διαβάζεις' },
        past: { ego: 'διάβασα', esy: 'διάβασες' },
        future: { ego: 'θα διαβάσω', esy: 'θα διαβάσεις' },
      },
    },
  ] satisfies GcseVerbEntry[],
}));

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span />,
  CheckCircle2: () => <span />,
  Table2: () => <span />,
  XCircle: () => <span />,
}));

vi.mock('../../../core/gcseCurriculum', () => ({
  GCSE_PRONOUNS: mockPronouns,
  GCSE_VERBS: mockVerbs,
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../../../utils/deterministicRandom', () => ({
  hashString: () => 99,
}));

vi.mock('../gcseQuestionBuilders', () => ({
  buildVerbDrillQuestions: (t: GcseVerbTenseMeta, seed: number) => buildDrillMock(t, seed),
}));

import { VerbTrainerModule } from '../VerbTrainerModule';

const presentMeta: GcseVerbTenseMeta = {
  levelId: 'gcse-verbs-present',
  tense: 'present',
  titleEl: 'Ενεστώτας',
  titleEn: 'Present',
  subtitleEn: 'Current actions',
};

const sampleQuestions: VerbDrillQuestion[] = [
  { verb: mockVerbs[0], pronoun: mockPronouns[0], correctForm: 'γράφω', options: ['γράφω', 'γράφεις', 'έγραψα'] },
  { verb: mockVerbs[1], pronoun: mockPronouns[1], correctForm: 'διαβάζεις', options: ['διαβάζω', 'διαβάζεις', 'διάβασα'] },
];

describe('VerbTrainerModule', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
    buildDrillMock.mockReset().mockReturnValue(sampleQuestions);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('toggles reference table, switches verbs, completes drill with right/wrong answers', () => {
    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();
    render(<VerbTrainerModule tenseMeta={presentMeta} onComplete={onComplete} />);

    // Toggle reference table and switch selected verb
    fireEvent.click(screen.getByRole('button', { name: /Quick Reference Table/i }));
    expect(screen.getByText(/γράφω \(to write\) — Ενεστώτας/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'διαβάζω' }));
    expect(screen.getByText(/διαβάζω \(to read\) — Ενεστώτας/i)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Hide Reference Table/i }));
    expect(screen.queryByText(/διαβάζω \(to read\) — Ενεστώτας/i)).not.toBeInTheDocument();

    // Q1 correct
    expect(screen.getByText('Drill 1 / 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'γράφω' }));
    expect(playSfxMock).toHaveBeenLastCalledWith('sparkle');
    expect(screen.getByText('Μπράβο! εγώ γράφω')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Next Verb/i }));

    // Q2 wrong
    expect(screen.getByText('Drill 2 / 2')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'διαβάζω' }));
    expect(playSfxMock).toHaveBeenLastCalledWith('owl');
    expect(screen.getByText('Σωστός τύπος: εσύ διαβάζεις')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Finish Verb Drill/i }));

    expect(onComplete).toHaveBeenCalledWith({
      levelId: 'gcse-verbs-present',
      correctCount: 1,
      totalCount: 2,
      gameMode: 'verbs_present',
      isHigher: false,
    });
  });

  it('shows empty state when no verb drills exist and sets isHigher=true for past tense', () => {
    buildDrillMock.mockReturnValueOnce([]);
    const r1 = render(
      <VerbTrainerModule tenseMeta={presentMeta} onComplete={vi.fn<(p: ModuleCompletionPayload) => void>()} />,
    );
    expect(screen.getByText('No verb conjugation drills available for this tense.')).toBeInTheDocument();
    r1.unmount();

    const onComplete = vi.fn<(p: ModuleCompletionPayload) => void>();
    buildDrillMock.mockReturnValueOnce([sampleQuestions[0]]);
    render(
      <VerbTrainerModule
        tenseMeta={{ ...presentMeta, levelId: 'gcse-verbs-past', tense: 'past', titleEl: 'Αόριστος', titleEn: 'Past' }}
        onComplete={onComplete}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'γράφω' }));
    fireEvent.click(screen.getByRole('button', { name: /Finish Verb Drill/i }));
    expect(onComplete).toHaveBeenCalledWith(expect.objectContaining({ gameMode: 'verbs_past', isHigher: true }));
  });
});
