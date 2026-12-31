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

import { MiddleSchoolAuditSection } from '../MiddleSchoolAuditSection';

const snapshot = {
  middleSchool: {
    articles: [
      {
        id: 'a1',
        emoji: '👦',
        article: 'ο',
        nounEl: 'φίλος',
        wordEn: 'friend',
        levelId: 'ms-1',
        ruleHintEl: 'αρσενικό',
        ruleHintEn: 'masculine',
      },
      {
        id: 'a2',
        emoji: '👧',
        article: 'η',
        nounEl: 'θάλασσα',
        wordEn: 'sea',
        levelId: 'ms-2',
        ruleHintEl: 'θηλυκό',
        ruleHintEn: 'feminine',
      },
    ],
    sentences: [
      {
        id: 's1',
        emoji: '☀️',
        english: 'The sun shines',
        tokensEl: ['Ο', 'ήλιος', 'λάμπει'],
        levelId: 'ms-1',
        grammarTipEn: 'Subject verb order',
      },
      {
        id: 's2',
        emoji: '🌙',
        english: 'Good night',
        tokensEl: ['Καληνύχτα'],
        levelId: 'ms-2',
        grammarTipEn: 'One word greeting',
      },
    ],
    dialogues: [
      {
        id: 'd1',
        scenarioEl: 'Φούρνος',
        scenarioEn: 'Bakery',
        levelId: 'ms-1',
        speakerPromptEl: 'Τι θα θέλατε;',
        speakerPromptEn: 'What would you like?',
        options: [
          { textEl: 'Ένα ψωμί', textEn: 'One bread', correct: true },
          { textEl: 'Αντίο', textEn: 'Goodbye', correct: false },
        ],
        explanationEn: 'Polite order',
        flags: [],
      },
      {
        id: 'd2',
        scenarioEl: 'Αγορά',
        scenarioEn: 'Market',
        levelId: 'ms-2',
        speakerPromptEl: 'Πόσο κάνει;',
        speakerPromptEn: 'How much is it?',
        options: [{ textEl: 'Δύο ευρώ', textEn: 'Two euros', correct: true }],
        explanationEn: 'Price answer',
        flags: [],
      },
    ],
  },
} as unknown as ContentAuditSnapshot;

describe('MiddleSchoolAuditSection', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders and filters articles, sentences, and dialogues across sub-tabs', () => {
    const { rerender } = render(
      <MiddleSchoolAuditSection snapshot={snapshot} searchQuery="" />,
    );
    expect(screen.getByText('φίλος')).toBeTruthy();
    expect(screen.getByText('θάλασσα')).toBeTruthy();

    rerender(<MiddleSchoolAuditSection snapshot={snapshot} searchQuery="friend" />);
    expect(screen.getByText('φίλος')).toBeTruthy();
    expect(screen.queryByText('θάλασσα')).toBeNull();

    rerender(<MiddleSchoolAuditSection snapshot={snapshot} searchQuery="sun" />);
    fireEvent.click(screen.getByRole('button', { name: /Sentence Builder/ }));
    expect(screen.getByText(/The sun shines/)).toBeTruthy();
    expect(screen.queryByText(/Good night/)).toBeNull();

    rerender(<MiddleSchoolAuditSection snapshot={snapshot} searchQuery="bakery" />);
    fireEvent.click(screen.getByRole('button', { name: /Dialogues/ }));
    expect(screen.getByText(/Bakery/)).toBeTruthy();
    expect(screen.getByText('✓ Correct Answer')).toBeTruthy();
    expect(screen.getByText('Distractor')).toBeTruthy();
    expect(screen.queryByText(/Market/)).toBeNull();

    rerender(<MiddleSchoolAuditSection snapshot={snapshot} searchQuery="" />);
    expect(screen.getByText(/Market/)).toBeTruthy();
  });
});
