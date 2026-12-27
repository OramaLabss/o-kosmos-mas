// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { WeeklyQuest } from '../../../../core/types';

vi.mock('lucide-react', () => ({
  Compass: () => <span data-testid="compass-icon" aria-hidden="true" />,
  Sparkles: () => <span data-testid="sparkles-icon" aria-hidden="true" />,
}));

vi.mock('../../../../components/ui/MythPrimitives', () => ({
  MythButton: ({
    children,
    onClick,
    icon,
  }: {
    children: ReactNode;
    onClick?: () => void;
    icon?: ReactNode;
  }) => (
    <button type="button" onClick={onClick}>
      {icon}
      {children}
    </button>
  ),
}));

import { WeeklyQuestBanner } from '../WeeklyQuestBanner';

const baseQuest: WeeklyQuest = {
  id: 'quest-1',
  classroomId: 'class-1',
  questType: 'story',
  targetId: 'tortoise-and-hare',
  titleEl: 'Η Χελώνα και ο Λαγός',
  titleEn: 'The Tortoise and the Hare',
  teacherNote: 'Read twice before Friday!',
  startsOn: '2026-12-21',
  endsOn: '2026-12-28',
  createdAt: '2026-12-21T09:00:00Z',
};

describe('WeeklyQuestBanner', () => {
  afterEach(() => {
    cleanup();
  });

  it('renders quest titles, school name, teacher note, and calls onPlayQuest on click', () => {
    const onPlayQuest = vi.fn<() => void>();
    render(
      <WeeklyQuestBanner
        quest={baseQuest}
        schoolName="St. Sophia School"
        onPlayQuest={onPlayQuest}
      />,
    );

    const section = screen.getByRole('region', { name: 'Weekly class quest' });
    expect(section.textContent).toContain('St. Sophia School • Weekly Quest');
    expect(section.textContent).toContain('Η Χελώνα και ο Λαγός');
    expect(section.textContent).toContain('• The Tortoise and the Hare');
    expect(section.textContent).toContain('“Read twice before Friday!”');

    fireEvent.click(screen.getByRole('button', { name: /Παίξε • Play Quest/ }));
    expect(onPlayQuest).toHaveBeenCalledTimes(1);
  });

  it('falls back to generic heading and omits teacher note when schoolName and teacherNote are absent', () => {
    const onPlayQuest = vi.fn<() => void>();
    render(
      <WeeklyQuestBanner
        quest={{ ...baseQuest, teacherNote: null }}
        onPlayQuest={onPlayQuest}
      />,
    );

    const section = screen.getByRole('region', { name: 'Weekly class quest' });
    expect(section.textContent).toContain("This Week's Quest");
    expect(section.textContent).not.toContain('St. Sophia School');
    expect(section.textContent).not.toContain('Read twice');
  });

  it('omits teacher note block when teacherNote is an empty string', () => {
    render(
      <WeeklyQuestBanner
        quest={{ ...baseQuest, teacherNote: '' }}
        onPlayQuest={vi.fn<() => void>()}
      />,
    );

    const section = screen.getByRole('region', { name: 'Weekly class quest' });
    expect(section.textContent).not.toContain('“”');
  });
});
