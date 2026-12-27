// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { act, cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { GreekAudioId } from '../../../core/greekAudioCatalog';
import type { WordMasterySummary } from '../../../core/wordMasteryInsights';

const playGreekAudioMock = vi.fn<(id: GreekAudioId) => void>();

vi.mock('lucide-react', () => ({
  BookOpenCheck: () => <svg data-testid="icon-book" />,
  Sparkles: () => <svg data-testid="icon-sparkles" />,
  Volume2: () => <svg data-testid="icon-volume" />,
}));

vi.mock('../../../services/mythAudio', () => ({
  playGreekAudio: (id: GreekAudioId) => playGreekAudioMock(id),
}));

vi.mock('../MythPrimitives', () => ({
  MythBadge: ({ children, tone, className }: { children: ReactNode; tone?: string; className?: string }) => (
    <span data-testid="myth-badge" data-tone={tone} className={className}>
      {children}
    </span>
  ),
  MythCard: ({ children, className }: { children: ReactNode; className?: string }) => (
    <section data-testid="myth-card" className={className}>
      {children}
    </section>
  ),
}));

import { WordMasteryPanel } from '../WordMasteryPanel';

function buildSummary(overrides: Partial<WordMasterySummary> = {}): WordMasterySummary {
  return {
    totalCatalogWords: 20,
    uniqueWordsPractised: 0,
    totalInteractions: 0,
    themeProgress: [],
    topPractisedWords: [],
    suggestedNextWords: [],
    ...overrides,
  };
}

describe('WordMasteryPanel', () => {
  beforeEach(() => {
    playGreekAudioMock.mockReset();
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('renders empty state with starter words and handles zero catalog words without NaN', () => {
    const summary = buildSummary({
      totalCatalogWords: 0,
      uniqueWordsPractised: 0,
      totalInteractions: 0,
      suggestedNextWords: [
        {
          wordId: 'word_ilios',
          greek: 'Ήλιος',
          english: 'Sun',
          phonetic: 'EE-lyos',
        },
        {
          wordId: 'word_nero',
          greek: 'Νερό',
          english: 'Water',
        },
      ],
    });

    render(<WordMasteryPanel summary={summary} />);

    expect(screen.getByText(/\/ 0 \(0%\)/)).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Overall Greek vocabulary progress' })).toHaveAttribute(
      'aria-valuenow',
      '0',
    );
    expect(screen.getByText(/Ready to begin!/i)).toBeInTheDocument();
    expect(screen.getByText(/Starter Words to Preview/i)).toBeInTheDocument();
    expect(screen.getByText('(EE-lyos)')).toBeInTheDocument();
    expect(screen.getByTestId('myth-badge')).toHaveTextContent('0 listens');
  });

  it('renders loading placeholders, subjectName, custom subtitle, headerRight, and singular listen badge', () => {
    const summary = buildSummary({
      totalCatalogWords: 10,
      uniqueWordsPractised: 1,
      totalInteractions: 1,
    });

    render(
      <WordMasteryPanel
        summary={summary}
        subjectName="Elena"
        subtitle="Custom subtitle text"
        loading={true}
        headerRight={<button type="button">Export</button>}
        className="custom-panel"
      />,
    );

    expect(screen.getByText(/— Elena/)).toBeInTheDocument();
    expect(screen.getByText('Custom subtitle text')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Export' })).toBeInTheDocument();
    expect(screen.getAllByText('—')).toHaveLength(2);
    expect(screen.getByTestId('myth-badge')).toHaveTextContent('1 listen');
    expect(screen.getByTestId('myth-card')).toHaveClass('custom-panel');
    expect(screen.queryByText(/Try Next Together/i)).not.toBeInTheDocument();
  });

  it('renders theme progress bars across 0%, low, high, and clamped >100% ranges', () => {
    const summary = buildSummary({
      totalCatalogWords: 100,
      uniqueWordsPractised: 1,
      totalInteractions: 12,
      themeProgress: [
        { id: 'empty', emoji: '🌊', labelEl: 'Θάλασσα', labelEn: 'Sea', practisedCount: 0, totalCount: 10, percent: 0 },
        { id: 'low', emoji: '☀️', labelEl: 'Φύση', labelEn: 'Nature', practisedCount: 1, totalCount: 50, percent: 2 },
        { id: 'high', emoji: '🦉', labelEl: 'Ζώα', labelEn: 'Animals', practisedCount: 6, totalCount: 10, percent: 60 },
        { id: 'over', emoji: '⭐', labelEl: 'Άστρα', labelEn: 'Stars', practisedCount: 12, totalCount: 10, percent: 120 },
      ],
    });

    const { container } = render(<WordMasteryPanel summary={summary} />);

    expect(screen.getByText('0/10')).toBeInTheDocument();
    expect(screen.getByText('1/50')).toBeInTheDocument();
    expect(screen.getByText('6/10')).toBeInTheDocument();
    expect(screen.getByText('12/10')).toBeInTheDocument();

    const overallBar = screen.getByRole('progressbar').firstElementChild as HTMLElement;
    expect(overallBar.style.width).toBe('4%');

    const themeBars = Array.from(container.querySelectorAll('.rounded-\\[14px\\] .h-2 > div')) as HTMLElement[];
    expect(themeBars[0].style.width).toBe('0%');
    expect(themeBars[0]).toHaveClass('bg-aegean-cobalt');
    expect(themeBars[1].style.width).toBe('6%');
    expect(themeBars[1]).toHaveClass('bg-aegean-cobalt');
    expect(themeBars[2].style.width).toBe('60%');
    expect(themeBars[2]).toHaveClass('bg-olive-green');
    expect(themeBars[3].style.width).toBe('100%');
    expect(themeBars[3]).toHaveClass('bg-olive-green');
  });

  it('plays top practiced and suggested words and handles overlapping active highlight timers', () => {
    vi.useFakeTimers();
    const summary = buildSummary({
      totalCatalogWords: 10,
      uniqueWordsPractised: 2,
      totalInteractions: 8,
      topPractisedWords: [
        { wordId: 'word_ilios', greek: 'Ήλιος', english: 'Sun', count: 5 },
      ],
      suggestedNextWords: [
        { wordId: 'word_delfini', greek: 'Δελφίνι', english: 'Dolphin', phonetic: 'dhel-FEE-nee' },
      ],
    });

    render(<WordMasteryPanel summary={summary} />);

    expect(screen.getByText(/Most Practised Words/i)).toBeInTheDocument();
    expect(screen.getByText(/Try Next Together/i)).toBeInTheDocument();

    const topBtn = screen.getByRole('button', { name: 'Listen to Ήλιος (Sun), practised 5 times' });
    const nextBtn = screen.getByRole('button', { name: 'Listen to Δελφίνι (Dolphin) in Greek' });

    fireEvent.click(topBtn);
    expect(playGreekAudioMock).toHaveBeenCalledWith('word_ilios');
    expect(topBtn).toHaveClass('ring-2', 'ring-olympus-gold');

    act(() => {
      vi.advanceTimersByTime(400);
    });
    fireEvent.click(nextBtn);
    expect(playGreekAudioMock).toHaveBeenCalledWith('word_delfini');
    expect(nextBtn).toHaveClass('ring-2', 'ring-aegean-cobalt');

    // First timer fires at 650ms — must NOT clear nextBtn's active ring
    act(() => {
      vi.advanceTimersByTime(300);
    });
    expect(nextBtn).toHaveClass('ring-2', 'ring-aegean-cobalt');

    // Second timer completes
    act(() => {
      vi.advanceTimersByTime(400);
    });
    expect(nextBtn).not.toHaveClass('ring-2');
    expect(topBtn).not.toHaveClass('ring-2');
  });
});
