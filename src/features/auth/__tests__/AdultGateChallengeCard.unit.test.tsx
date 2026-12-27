// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('lucide-react', () => ({
  RefreshCw: () => <span data-testid="icon-refresh" />,
  UserCheck: () => <span data-testid="icon-user-check" />,
}));

vi.mock('../adultGateQuestions', () => ({
  ADULT_CHECK_QUESTIONS: [
    { a: 6, b: 7 },
    { a: 9, b: 8 },
  ],
}));

import { AdultGateChallengeCard } from '../AdultGateChallengeCard';

describe('AdultGateChallengeCard', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders active question, birth year input, and local-only disclaimer', () => {
    render(
      <AdultGateChallengeCard
        birthYearInput="1988"
        onBirthYearChange={vi.fn<(value: string) => void>()}
        adultQuestionIdx={1}
        adultAnswerInput="72"
        onAdultAnswerChange={vi.fn<(value: string) => void>()}
        onRefreshQuestion={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText('Adult Verification (18+)')).toBeInTheDocument();
    expect(screen.getByLabelText('Year of Birth')).toHaveValue('1988');
    expect(screen.getByLabelText(/Quick Adult Check: 9 × 8 = \?/)).toHaveValue('72');
    expect(screen.getByText(/never saved/i)).toBeInTheDocument();
  });

  it('falls back to first question when adultQuestionIdx is out of bounds', () => {
    render(
      <AdultGateChallengeCard
        birthYearInput=""
        onBirthYearChange={vi.fn<(value: string) => void>()}
        adultQuestionIdx={99}
        adultAnswerInput=""
        onAdultAnswerChange={vi.fn<(value: string) => void>()}
        onRefreshQuestion={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByLabelText(/Quick Adult Check: 6 × 7 = \?/)).toBeInTheDocument();
  });

  it('sanitizes birth year to max 4 digits and answer to max 3 digits', () => {
    const onBirthYearChange = vi.fn<(value: string) => void>();
    const onAdultAnswerChange = vi.fn<(value: string) => void>();

    render(
      <AdultGateChallengeCard
        birthYearInput=""
        onBirthYearChange={onBirthYearChange}
        adultQuestionIdx={0}
        adultAnswerInput=""
        onAdultAnswerChange={onAdultAnswerChange}
        onRefreshQuestion={vi.fn<() => void>()}
      />,
    );

    fireEvent.change(screen.getByLabelText('Year of Birth'), { target: { value: '19ab8899' } });
    expect(onBirthYearChange).toHaveBeenCalledWith('1988');

    fireEvent.change(screen.getByLabelText(/Quick Adult Check/), { target: { value: '4x29y' } });
    expect(onAdultAnswerChange).toHaveBeenCalledWith('429');
  });

  it('invokes onRefreshQuestion when clicking the new question button', () => {
    const onRefreshQuestion = vi.fn<() => void>();

    render(
      <AdultGateChallengeCard
        birthYearInput=""
        onBirthYearChange={vi.fn<(value: string) => void>()}
        adultQuestionIdx={0}
        adultAnswerInput=""
        onAdultAnswerChange={vi.fn<(value: string) => void>()}
        onRefreshQuestion={onRefreshQuestion}
      />,
    );

    fireEvent.click(screen.getByRole('button', { name: 'New adult verification question' }));
    expect(onRefreshQuestion).toHaveBeenCalledTimes(1);
  });
});
