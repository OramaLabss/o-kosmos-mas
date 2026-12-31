// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom } from '../../../core/types';

vi.mock('lucide-react', () => ({
  ArrowLeft: () => <svg data-testid="arrow-left-icon" aria-hidden="true" />,
  Volume2: () => <svg data-testid="volume-on-icon" aria-hidden="true" />,
  VolumeX: () => <svg data-testid="volume-off-icon" aria-hidden="true" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  BilingualLabel: ({ el, en }: { el: string; en: string }) => (
    <span data-testid="bilingual-label">
      <span>{el}</span>
      <span>{en}</span>
    </span>
  ),
  GreekWordChip: ({ audioId }: { audioId: string }) => (
    <span data-testid="word-chip">{audioId}</span>
  ),
  MythBadge: ({ tone, children }: { tone?: string; children: ReactNode }) => (
    <span data-testid="myth-badge" data-tone={tone}>
      {children}
    </span>
  ),
}));

vi.mock('../../../components/ui/SchoolBrandBadge', () => ({
  SchoolLogoAvatar: ({ schoolName, logoUrl }: { schoolName: string; logoUrl?: string | null }) => (
    <span data-testid="school-avatar" data-logo={logoUrl ?? ''}>
      {schoolName}
    </span>
  ),
}));

vi.mock('../archipelagoLayout', () => ({
  AEGEAN_SCENERY_WORDS: ['word_karavi', 'word_delfini'],
}));

import { AegeanSceneryWordsBar, OdysseyHeaderBar } from '../OdysseyHeaderBar';

const MOCK_CLASSROOM: Classroom = {
  id: 'cls-1',
  schoolName: 'Aegean Academy',
  schoolLogoUrl: '/school.png',
  className: 'Athena',
  teacherDisplayName: 'Ms Sofia',
  classCode: 'MYT-2',
  activeTerm: 2,
  releases: {},
};

describe('OdysseyHeaderBar', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders family mode badge, stars, unmuted icon, and fires navigation/mute callbacks', () => {
    const onNavigateHome = vi.fn<() => void>();
    const onToggleMute = vi.fn<() => void>();

    render(
      <OdysseyHeaderBar
        isSchoolLinked={false}
        classroom={null}
        earnedStars={9}
        totalPossibleStars={24}
        soundMuted={false}
        onNavigateHome={onNavigateHome}
        onToggleMute={onToggleMute}
      />,
    );

    expect(screen.getByText('Οικογενειακή Λειτουργία • Family Mode')).toBeInTheDocument();
    expect(screen.getByText('9/24 ★')).toBeInTheDocument();
    expect(screen.getByTestId('volume-on-icon')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Αρχική • Home' }));
    expect(onNavigateHome).toHaveBeenCalledTimes(1);

    fireEvent.click(screen.getByRole('button', { name: 'Mute sound' }));
    expect(onToggleMute).toHaveBeenCalledTimes(1);
  });

  it('renders school classroom info and muted toggle button', () => {
    render(
      <OdysseyHeaderBar
        isSchoolLinked
        classroom={MOCK_CLASSROOM}
        earnedStars={12}
        totalPossibleStars={24}
        soundMuted
        onNavigateHome={vi.fn<() => void>()}
        onToggleMute={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByTestId('school-avatar')).toHaveAttribute('data-logo', '/school.png');
    expect(screen.getByText('Term 2')).toBeInTheDocument();
    expect(screen.getByText(/Τάξη Ms Sofia/)).toBeInTheDocument();
    expect(screen.getByTestId('volume-off-icon')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Unmute sound' })).toBeInTheDocument();
  });
});

describe('AegeanSceneryWordsBar', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders bilingual prompt and GreekWordChip for each scenery word', () => {
    render(<AegeanSceneryWordsBar />);

    expect(screen.getByRole('region', { name: 'Aegean Map Greek Words' })).toBeInTheDocument();
    expect(screen.getByText('Άκουσε το Αιγαίο!')).toBeInTheDocument();
    const chips = screen.getAllByTestId('word-chip');
    expect(chips).toHaveLength(2);
    expect(chips[0]).toHaveTextContent('word_karavi');
    expect(chips[1]).toHaveTextContent('word_delfini');
  });
});
