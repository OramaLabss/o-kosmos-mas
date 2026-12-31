// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ClassroomStudentSummary } from '../../../core/types';
import type { ClassroomAnalyticsBundle } from '../../../services/platformSupabase';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythAvatar: ({
    name,
    preferCompanionArt,
  }: {
    name: string;
    preferCompanionArt?: boolean;
  }) => <div data-testid={`avatar-${name}`} data-prefer={String(preferCompanionArt)} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythModal: ({ open, children }: { open: boolean; children: ReactNode }) =>
    open ? <div role="dialog">{children}</div> : null,
  getCompanionLabelEl: (c: string) => `EL:${c}`,
  getWearableLabel: (w: string) => `W:${w}`,
}));

import { StudentInsightsModal } from '../StudentInsightsModal';

const elena: ClassroomStudentSummary = {
  id: 's1',
  displayName: 'Elena',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  laurelPoints: 4,
  statusLabel: 'Active',
};

const summaryWithSouvenirs: ClassroomAnalyticsBundle['students'][number] = {
  studentId: 's1',
  displayName: 'Elena',
  levelsCompleted: 6,
  totalStars: 18,
  gamesPlayed: 9,
  bestScore: 100,
  avgAccuracyPct: 120,
  favoriteGame: 'Listen & Match',
  storiesCompleted: 3,
  lastActiveLabel: '2m ago',
  souvenirLabels: ['Golden Owl', 'Olive Vase'],
};

describe('StudentInsightsModal', () => {
  afterEach(() => {
    cleanup();
  });

  it('does not render when student is null', () => {
    render(
      <StudentInsightsModal
        student={null}
        summary={null}
        onClose={vi.fn<() => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
      />,
    );
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('shows loading message when summary is null', () => {
    render(
      <StudentInsightsModal
        student={elena}
        summary={null}
        onClose={vi.fn<() => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
      />,
    );
    expect(screen.getByText('Loading analytics for Elena...')).toBeInTheDocument();
    expect(screen.getByTestId('avatar-Elena')).toHaveAttribute('data-prefer', 'false');
  });

  it('renders full analytics with souvenirs and triggers close/award actions', () => {
    const onClose = vi.fn<() => void>();
    const onAward = vi.fn<(s: ClassroomStudentSummary) => void>();

    render(
      <StudentInsightsModal
        student={{ ...elena, displayName: 'Nikos' }}
        summary={summaryWithSouvenirs}
        onClose={onClose}
        onAwardLaurel={onAward}
      />,
    );

    expect(screen.getByTestId('avatar-Nikos')).toHaveAttribute('data-prefer', 'true');
    expect(screen.getByText('Earned Village Souvenirs (2)')).toBeInTheDocument();
    expect(screen.getByText('Golden Owl')).toBeInTheDocument();
    expect(screen.getByText('Olive Vase')).toBeInTheDocument();
    expect(screen.getByText('120%')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Award Laurel Points (+1 ★)' }));
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onAward).toHaveBeenCalledWith(expect.objectContaining({ displayName: 'Nikos' }));

    fireEvent.click(screen.getByRole('button', { name: 'Close student insights' }));
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('renders empty souvenirs message when student has none', () => {
    render(
      <StudentInsightsModal
        student={elena}
        summary={{ ...summaryWithSouvenirs, avgAccuracyPct: -5, souvenirLabels: [] }}
        onClose={vi.fn<() => void>()}
        onAwardLaurel={vi.fn<(s: ClassroomStudentSummary) => void>()}
      />,
    );

    expect(screen.getByText('Earned Village Souvenirs (0)')).toBeInTheDocument();
    expect(screen.getByText(/No Village Souvenirs earned yet/)).toBeInTheDocument();
  });
});
