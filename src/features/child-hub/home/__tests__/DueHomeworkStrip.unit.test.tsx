// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ReactNode } from 'react';
import type { DueAssignment } from '../../../../core/levelRelease';
import type { Classroom } from '../../../../core/types';

const getDueNextAssignmentsMock = vi.hoisted(() =>
  vi.fn<(params: { releases: Classroom['releases']; completedLevelIds: Set<string> }) => DueAssignment[]>(),
);

vi.mock('lucide-react', () => ({
  BookOpen: () => <span data-testid="book-open-icon" aria-hidden="true" />,
  CheckCircle2: () => <span data-testid="check-circle-icon" aria-hidden="true" />,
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

vi.mock('../../../../core/levelRelease', () => ({
  getDueNextAssignments: getDueNextAssignmentsMock,
}));

import { DueHomeworkStrip } from '../DueHomeworkStrip';

function makeAssignment(overrides: Partial<DueAssignment> & { id: string }): DueAssignment {
  const { id, level, release, ...rest } = overrides;
  return {
    level: {
      id,
      levelIndex: 1,
      termNumber: 1,
      title: `Title ${id}`,
      titleEl: `Τίτλος ${id}`,
      skillTopic: 'Letters',
      skillTopicEl: 'Γράμματα',
      islandName: 'Delos',
      islandNameEl: 'Δήλος',
      ...level,
    },
    release: {
      levelId: id,
      status: 'unlocked',
      releaseAt: null,
      completedCount: 0,
      playingCount: 0,
      ...release,
    },
    category: 'odyssey',
    isLatestRelease: true,
    isCompleted: false,
    isOverdue: false,
    releaseAt: null,
    dueAt: null,
    ...rest,
  };
}

describe('DueHomeworkStrip', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-12-20T12:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
    cleanup();
  });

  it('renders nothing when classroomId is absent', () => {
    const { container } = render(
      <DueHomeworkStrip
        completedLevelIds={[]}
        releases={{}}
        onOpenAssignment={vi.fn<(item: DueAssignment) => void>()}
        onReplayLetters={vi.fn<() => void>()}
      />,
    );

    expect(container.firstChild).toBeNull();
    expect(getDueNextAssignmentsMock).not.toHaveBeenCalled();
  });

  it('renders nothing when there are no due assignments and defaults releases to empty object', () => {
    getDueNextAssignmentsMock.mockReturnValue([]);

    const { container } = render(
      <DueHomeworkStrip
        classroomId="class-1"
        completedLevelIds={['lvl-1']}
        onOpenAssignment={vi.fn<(item: DueAssignment) => void>()}
        onReplayLetters={vi.fn<() => void>()}
      />,
    );

    expect(container.firstChild).toBeNull();
    expect(getDueNextAssignmentsMock).toHaveBeenCalledWith({
      releases: {},
      completedLevelIds: new Set(['lvl-1']),
    });
  });

  it('shows completion banner and triggers onReplayLetters when latest release is completed', () => {
    getDueNextAssignmentsMock.mockReturnValue([
      makeAssignment({ id: 'a-1', isLatestRelease: true, isCompleted: true }),
    ]);
    const onReplayLetters = vi.fn<() => void>();

    render(
      <DueHomeworkStrip
        classroomId="class-1"
        completedLevelIds={['a-1']}
        onOpenAssignment={vi.fn<(item: DueAssignment) => void>()}
        onReplayLetters={onReplayLetters}
      />,
    );

    expect(screen.getByText(/Μπράβο! Ολοκλήρωσες την εργασία της εβδομάδας!/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: /Επανάληψη • Replay Letters/ }));
    expect(onReplayLetters).toHaveBeenCalledTimes(1);
  });

  it('shows latest uncompleted assignments capped at 4 and handles alphabet label parsing, overdue and date formats', () => {
    const items: DueAssignment[] = [
      makeAssignment({
        id: 'alpha-1',
        category: 'alphabet',
        isLatestRelease: true,
        isCompleted: false,
        isOverdue: false,
        dueAt: '2026-12-22T12:00:00.000Z', // within 7 days -> weekday
        level: {
          id: 'alpha-1',
          levelIndex: 1,
          termNumber: 1,
          title: 'Alpha Beta',
          titleEl: 'Μάθημα 1 • Άλφα',
          skillTopic: 'Pair',
          skillTopicEl: 'Ζευγάρι • Α α',
          islandName: 'Naxos',
          islandNameEl: 'Νάξος',
        },
      }),
      makeAssignment({
        id: 'alpha-fallback',
        category: 'alphabet',
        isLatestRelease: true,
        isCompleted: false,
        isOverdue: true,
        dueAt: '2027-01-15T12:00:00.000Z', // > 7 days -> formatted date
        level: {
          id: 'alpha-fallback',
          levelIndex: 2,
          termNumber: 1,
          title: 'Gamma',
          titleEl: 'Γάμμα',
          skillTopic: 'Single',
          skillTopicEl: 'Χωρίς διαχωριστικό',
          islandName: 'Naxos',
          islandNameEl: 'Νάξος',
        },
      }),
      makeAssignment({
        id: 'bad-date',
        isLatestRelease: true,
        isCompleted: false,
        dueAt: 'not-a-date',
      }),
      makeAssignment({
        id: 'no-date',
        isLatestRelease: true,
        isCompleted: false,
        dueAt: null,
      }),
      makeAssignment({
        id: 'overflow-5',
        isLatestRelease: true,
        isCompleted: false,
      }),
    ];
    getDueNextAssignmentsMock.mockReturnValue(items);
    const onOpenAssignment = vi.fn<(item: DueAssignment) => void>();

    render(
      <DueHomeworkStrip
        classroomId="class-1"
        completedLevelIds={[]}
        onOpenAssignment={onOpenAssignment}
        onReplayLetters={vi.fn<() => void>()}
      />,
    );

    const buttons = screen.getAllByRole('button');
    expect(buttons).toHaveLength(4);
    expect(buttons[0].textContent).toContain('Α α');
    expect(buttons[0].textContent).toContain('Άλφα');
    expect(buttons[0].textContent).toContain('Μέχρι Τρί • Due Tue');
    expect(buttons[1].textContent).toContain('Γάμμα');
    expect(buttons[1].textContent).toContain('Due 15 Jan');
    expect(buttons[1].innerHTML).toContain('bg-terracotta-deep');
    expect(buttons[2].textContent).toBe('Τίτλος bad-date');
    expect(buttons[3].textContent).toBe('Τίτλος no-date');
    expect(screen.queryByText('Τίτλος overflow-5')).toBeNull();

    fireEvent.click(buttons[0]);
    expect(onOpenAssignment).toHaveBeenCalledWith(items[0]);
  });

  it('falls back to other uncompleted assignments when no latest release exists', () => {
    const older = makeAssignment({
      id: 'older-1',
      isLatestRelease: false,
      isCompleted: false,
    });
    getDueNextAssignmentsMock.mockReturnValue([older]);

    render(
      <DueHomeworkStrip
        classroomId="class-1"
        completedLevelIds={[]}
        onOpenAssignment={vi.fn<(item: DueAssignment) => void>()}
        onReplayLetters={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Τίτλος older-1' })).toBeTruthy();
  });

  it('shows completion banner when all assignments are completed even if none are marked latest', () => {
    getDueNextAssignmentsMock.mockReturnValue([
      makeAssignment({ id: 'done-1', isLatestRelease: false, isCompleted: true }),
    ]);

    render(
      <DueHomeworkStrip
        classroomId="class-1"
        completedLevelIds={['done-1']}
        onOpenAssignment={vi.fn<(item: DueAssignment) => void>()}
        onReplayLetters={vi.fn<() => void>()}
      />,
    );

    expect(screen.getByText(/Μπράβο! Ολοκλήρωσες την εργασία της εβδομάδας!/)).toBeTruthy();
  });
});
