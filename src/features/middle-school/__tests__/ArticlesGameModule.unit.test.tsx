// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { MsArticleItem } from '../../../core/middleSchoolCurriculum';

const playTactileSfxMock = vi.fn<(sfx: string) => void>();

vi.mock('lucide-react', () => ({
  ArrowRight: () => <span data-testid="icon-arrow-right" />,
  Lightbulb: () => <span data-testid="icon-lightbulb" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    disabled,
  }: ButtonHTMLAttributes<HTMLButtonElement> & { icon?: ReactNode }) => (
    <button type="button" onClick={onClick} disabled={disabled}>
      {children}
    </button>
  ),
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playTactileSfxMock(sfx),
}));

vi.mock('../middleSchoolHelpers', () => ({
  ARTICLE_OPTIONS: [
    {
      article: 'ο',
      labelEn: 'Masculine',
      endingsHint: '-ος / -ας / -ης',
      colorClass: 'masculine-cls',
    },
    {
      article: 'η',
      labelEn: 'Feminine',
      endingsHint: '-α / -η',
      colorClass: 'feminine-cls',
    },
    {
      article: 'το',
      labelEn: 'Neutral',
      endingsHint: '-ο / -ι / -μα',
      colorClass: 'neutral-cls',
    },
  ],
}));

import { ArticlesGameModule } from '../ArticlesGameModule';

const sampleItem: MsArticleItem = {
  id: 'art-1',
  levelId: 'ms-1',
  article: 'η',
  nounEl: 'θάλασσα',
  wordEn: 'the sea',
  emoji: '🌊',
  ruleHintEl: 'Οι λέξεις σε -α είναι συνήθως θηλυκές.',
  ruleHintEn: 'Nouns ending in -α are usually feminine.',
};

describe('ArticlesGameModule', () => {
  beforeEach(() => {
    playTactileSfxMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('toggles ending-rule hint, records wrong guesses, locks on correct choice, and advances', () => {
    const onCorrectAnswer = vi.fn<() => void>();
    const onWrongAnswer = vi.fn<() => void>();
    const onAdvance = vi.fn<() => void>();

    render(
      <ArticlesGameModule
        item={sampleItem}
        isLastQuestion={false}
        onCorrectAnswer={onCorrectAnswer}
        onWrongAnswer={onWrongAnswer}
        onAdvance={onAdvance}
      />,
    );

    expect(screen.getByText('___')).toBeInTheDocument();
    expect(screen.getByText('θάλασσα')).toBeInTheDocument();
    expect(screen.getByText(sampleItem.ruleHintEn)).toBeInTheDocument();

    // Toggle hint off and back on
    fireEvent.click(screen.getByRole('button', { name: /Ending Rule Hint/i }));
    expect(screen.queryByText(sampleItem.ruleHintEn)).not.toBeInTheDocument();
    expect(screen.getByText('Show')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Ending Rule Hint/i }));
    expect(screen.getByText(sampleItem.ruleHintEn)).toBeInTheDocument();

    // Wrong pick
    fireEvent.click(screen.getByRole('button', { name: /Masculine/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('pop');
    expect(onWrongAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Try again! Look at the ending of θάλασσα/i)).toBeInTheDocument();

    // Correct pick
    fireEvent.click(screen.getByRole('button', { name: /Feminine/i }));
    expect(playTactileSfxMock).toHaveBeenCalledWith('sparkle');
    expect(onCorrectAnswer).toHaveBeenCalledTimes(1);
    expect(screen.getByText(/Σωστά! «η θάλασσα» = the sea/i)).toBeInTheDocument();

    // Clicking another article after correct status is ignored
    fireEvent.click(screen.getByRole('button', { name: /Neutral/i }));
    expect(onWrongAnswer).toHaveBeenCalledTimes(1);
    expect(onCorrectAnswer).toHaveBeenCalledTimes(1);

    // Advance resets state and calls onAdvance
    fireEvent.click(screen.getByRole('button', { name: /Επόμενο • Next/i }));
    expect(onAdvance).toHaveBeenCalledTimes(1);
    expect(screen.getByText('___')).toBeInTheDocument();
  });

  it('displays Finish CTA on the last question', () => {
    const onAdvance = vi.fn<() => void>();
    render(
      <ArticlesGameModule
        item={sampleItem}
        isLastQuestion={true}
        onCorrectAnswer={vi.fn<() => void>()}
        onWrongAnswer={vi.fn<() => void>()}
        onAdvance={onAdvance}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: /Feminine/i }));
    const finishBtn = screen.getByRole('button', { name: /Ολοκλήρωση • Finish/i });
    expect(finishBtn).toBeInTheDocument();
    fireEvent.click(finishBtn);
    expect(onAdvance).toHaveBeenCalledTimes(1);
  });
});
