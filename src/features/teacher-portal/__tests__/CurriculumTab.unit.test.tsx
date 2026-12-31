// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Classroom } from '../../../core/types';

vi.mock('../../../components/ui/MythPrimitives', () => ({
  GreekWordChip: ({ audioId }: { audioId: string }) => <span data-testid={`word-${audioId}`} />,
  MythBadge: ({ children, tone }: { children: ReactNode; tone?: string }) => (
    <span data-tone={tone}>{children}</span>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: [
    {
      id: 'lvl-unlocked',
      levelIndex: 1,
      termNumber: 1,
      title: 'Olive Grove',
      titleEl: 'Ελαιώνας',
      skillTopic: 'Counting',
      skillTopicEl: 'Μέτρηση',
      islandName: 'Naxos',
      rewardGiftLabel: 'Olive Crown',
      rewardGiftLabelEl: 'Στεφάνι',
    },
    {
      id: 'lvl-scheduled',
      levelIndex: 2,
      termNumber: 2,
      title: 'Harbor',
      titleEl: 'Λιμάνι',
      skillTopic: 'Patterns',
      skillTopicEl: 'Μοτίβα',
      islandName: 'Paros',
      rewardGiftLabel: 'Boat Toy',
    },
    {
      id: 'lvl-locked',
      levelIndex: 3,
      termNumber: 3,
      title: 'Olympus',
      titleEl: 'Όλυμπος',
      skillTopic: 'Stories',
      skillTopicEl: 'Ιστορίες',
      islandName: 'Crete',
    },
  ],
}));

vi.mock('../teacherPortalUtils', () => ({
  TERM_VOCABULARY: [
    {
      term: 1,
      title: 'Term 1 Vocab',
      titleEl: 'Α΄ Τρίμηνο',
      wordIds: ['word_elia', 'word_delfini'],
    },
  ],
  formatScheduledBadgeDate: (iso: string | null | undefined) => (iso ? `DATE:${iso}` : 'Upcoming'),
}));

import { CurriculumTab } from '../CurriculumTab';

describe('CurriculumTab', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders vocabulary previews and unlocked, scheduled, and locked level states', () => {
    const classroom: Classroom = {
      id: 'cls-1',
      schoolName: 'St. Sophia',
      className: 'Year 1',
      teacherDisplayName: 'Ms. Eleni',
      classCode: 'MYT-1',
      activeTerm: 1,
      totalStudents: 10,
      connectedFamilies: 8,
      students: [],
      releases: {
        'lvl-unlocked': {
          levelId: 'lvl-unlocked',
          status: 'unlocked',
          releaseAt: '2026-01-01T00:00:00Z',
          completedCount: 6,
        },
        'lvl-scheduled': {
          levelId: 'lvl-scheduled',
          status: 'scheduled',
          releaseAt: '2026-02-01T00:00:00Z',
          completedCount: 0,
        },
      },
    };

    render(<CurriculumTab classroom={classroom} />);

    expect(screen.getByText('Odyssey Curriculum Map (3 Islands)')).toBeInTheDocument();
    expect(screen.getByText('Term 1 Vocab')).toBeInTheDocument();
    expect(screen.getByTestId('word-word_elia')).toBeInTheDocument();
    expect(screen.getByTestId('word-word_delfini')).toBeInTheDocument();

    expect(screen.getByText('Unlocked')).toBeInTheDocument();
    expect(screen.getByText('Scheduled: DATE:2026-02-01T00:00:00Z')).toBeInTheDocument();
    expect(screen.getByText('Term 3')).toBeInTheDocument();

    expect(screen.getByText('Completed: 6/10 students')).toBeInTheDocument();
    expect(screen.getByText('Gift: Olive Crown (Στεφάνι)')).toBeInTheDocument();
    expect(screen.getByText('Gift: Boat Toy')).toBeInTheDocument();
  });

  it('formats scheduled badge with fallback when releaseAt is missing', () => {
    const classroom: Classroom = {
      id: 'cls-1',
      schoolName: 'St. Sophia',
      className: 'Year 1',
      teacherDisplayName: 'Ms. Eleni',
      classCode: 'MYT-1',
      activeTerm: 1,
      totalStudents: 4,
      connectedFamilies: 4,
      students: [],
      releases: {
        'lvl-scheduled': {
          levelId: 'lvl-scheduled',
          status: 'scheduled',
          releaseAt: null,
        },
      },
    };

    render(<CurriculumTab classroom={classroom} />);
    expect(screen.getByText('Scheduled: Upcoming')).toBeInTheDocument();
    expect(screen.getAllByText('Completed: 0/4 students')).toHaveLength(3);
  });
});
