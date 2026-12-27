// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ContentAuditSnapshot } from '../../../../core/contentAuditCatalog';

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../AuditMediaPreviews', () => ({
  FlagBadgeList: () => <span data-testid="flags" />,
}));

import { GcseAuditSection } from '../GcseAuditSection';

const snapshot = {
  gcse: {
    themes: [{ id: 'theme-1', themeNumber: 1, titleEn: 'Identity & Culture' }],
    difficultyMeta: {
      foundation: { id: 'foundation', labelEn: 'Foundation', gradeBand: '1–5' },
      higher: { id: 'higher', labelEn: 'Higher', gradeBand: '6–9' },
    },
    vocabulary: [
      {
        id: 'gv-1',
        greek: 'οικογένεια',
        english: 'family',
        exampleEl: 'Η οικογένειά μου είναι μεγάλη.',
        exampleEn: 'My family is big.',
        themeId: 'theme-1',
        difficulty: 'foundation',
        flags: [],
      },
      {
        id: 'gv-2',
        greek: 'περιβάλλον',
        english: 'environment',
        exampleEl: 'Προστατεύουμε το περιβάλλον.',
        exampleEn: 'We protect the environment.',
        themeId: 'theme-2',
        difficulty: 'higher',
        flags: [],
      },
    ],
    verbTenses: [{ tense: 'present', titleEn: 'Present', titleEl: 'Ενεστώτας' }],
    pronouns: [{ key: 'ego', greek: 'εγώ', english: 'I' }],
    verbs: [
      {
        id: 'v-1',
        greek: 'γράφω',
        english: 'write',
        grammarTipEn: 'Regular -ω verb',
        conjugations: { present: { ego: 'γράφω' } },
      },
      {
        id: 'v-2',
        greek: 'τρώω',
        english: 'eat',
        grammarTipEn: 'Contracted verb',
        conjugations: { present: { ego: 'τρώω' } },
      },
    ],
    examPacks: {
      'gcse-exam-foundation': {
        tierLabelEn: 'Foundation Tier',
        gradeBand: 'Grades 1–5',
        readingPassages: [
          {
            id: 'rp-1',
            titleEl: 'Διακοπές',
            titleEn: 'Holidays',
            themeId: 'theme-1',
            passageEl: 'Πήγα στην Κρήτη.',
            statements: [
              {
                id: 's1',
                statementEn: 'Went to Crete',
                statementEl: 'Πήγε στην Κρήτη',
                answer: 'true',
                explanationEn: 'Directly stated',
              },
              {
                id: 's2',
                statementEn: 'Went to Athens',
                statementEl: 'Πήγε στην Αθήνα',
                answer: 'false',
                explanationEn: 'Contradicted',
              },
              {
                id: 's3',
                statementEn: 'Stayed 7 days',
                statementEl: 'Έμεινε 7 μέρες',
                answer: 'not_mentioned',
                explanationEn: 'Not in text',
              },
            ],
          },
        ],
        translationTasks: [
          {
            id: 'tr-1',
            englishPrompt: 'I love Greece',
            expectedGreek: 'Αγαπώ την Ελλάδα',
            correctTokens: ['Αγαπώ', 'την', 'Ελλάδα'],
            distractorTokens: ['το'],
            grammarHintEn: 'Accusative feminine',
            grammarHintEl: 'Αιτιατική θηλυκού',
          },
        ],
      },
      'gcse-exam-higher': {
        tierLabelEn: 'Higher Tier',
        gradeBand: 'Grades 6–9',
        readingPassages: [],
        translationTasks: [],
      },
    },
  },
} as unknown as ContentAuditSnapshot;

describe('GcseAuditSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('filters GCSE vocabulary by theme, difficulty, and searchQuery', () => {
    const { rerender } = render(<GcseAuditSection snapshot={snapshot} searchQuery="" />);
    expect(screen.getByText('οικογένεια')).toBeTruthy();
    expect(screen.getByText('περιβάλλον')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter GCSE Theme'), {
      target: { value: 'theme-1' },
    });
    expect(screen.getByText('οικογένεια')).toBeTruthy();
    expect(screen.queryByText('περιβάλλον')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter GCSE Theme'), {
      target: { value: 'all' },
    });
    fireEvent.change(screen.getByLabelText('Filter GCSE Difficulty'), {
      target: { value: 'higher' },
    });
    expect(screen.getByText('περιβάλλον')).toBeTruthy();
    expect(screen.queryByText('οικογένεια')).toBeNull();

    fireEvent.change(screen.getByLabelText('Filter GCSE Difficulty'), {
      target: { value: 'all' },
    });
    rerender(<GcseAuditSection snapshot={snapshot} searchQuery="family" />);
    expect(screen.getByText('οικογένεια')).toBeTruthy();
    expect(screen.queryByText('περιβάλλον')).toBeNull();
  });

  it('switches to verbs tab (with search filtering) and exams tab (switching Foundation/Higher)', () => {
    render(<GcseAuditSection snapshot={snapshot} searchQuery="write" />);

    fireEvent.click(screen.getByRole('button', { name: /Verb Conjugations/ }));
    expect(screen.getByText(/Regular -ω verb/)).toBeTruthy();
    expect(screen.queryByText(/Contracted verb/)).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: /Exam Practice/ }));
    expect(screen.getByText('Answer: TRUE')).toBeTruthy();
    expect(screen.getByText('Answer: FALSE')).toBeTruthy();
    expect(screen.getByText('Answer: NOT_MENTIONED')).toBeTruthy();
    expect(screen.getByText('EN Prompt: I love Greece')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: /Higher Tier/ }));
    expect(screen.getByText('Reading Comprehension (0 passages)')).toBeTruthy();
    expect(screen.getByText('Translation Tasks (0)')).toBeTruthy();
  });
});
