// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type {
  ClassLevelRelease,
  ClassStoryPost,
  Classroom,
  CurriculumLevel,
  FamilySettings,
} from '../../../core/types';
import type { ParentTab } from '../parentPortalConstants';

vi.mock('lucide-react', () => ({
  Calendar: () => <span data-testid="icon-calendar" />,
  CheckCircle2: () => <span data-testid="icon-check" />,
  Link2: () => <span data-testid="icon-link" />,
  School: () => <span data-testid="icon-school" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
  MythToggle: ({
    checked,
    onChange,
    label,
  }: {
    checked: boolean;
    onChange: (next: boolean) => void;
    label: string;
  }) => (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      onClick={() => onChange(!checked)}
    />
  ),
}));

vi.mock('../../../utils/dateFormatting', () => ({
  formatScheduledDate: (iso: string | null) => `Formatted(${iso ?? 'none'})`,
}));

vi.mock('../parentPortalConstants', () => ({
  formatTime12h: (t: string) => `12h(${t})`,
}));

vi.mock('../ParentWidgets', () => ({
  BalanceBar: ({ label, percent }: { label: string; percent: number }) => (
    <div data-testid="balance-bar">
      {label}:{percent}%
    </div>
  ),
}));

import { OverviewBottomPanels } from '../OverviewBottomPanels';

const classroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  className: 'Year 2',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 2,
  totalStudents: 12,
  connectedFamilies: 9,
  releases: {},
  students: [],
};

const familyEnabled: FamilySettings = {
  parentName: 'Maria',
  dailyLimitEnabled: true,
  dailyLimitMinutes: 30,
  bedtimeModeEnabled: true,
  bedtimeStoryTime: '19:30',
};

const familyDisabled: FamilySettings = {
  parentName: 'Maria',
  dailyLimitEnabled: false,
  dailyLimitMinutes: 45,
  bedtimeModeEnabled: false,
  bedtimeStoryTime: '20:00',
};

const scheduledUnlock: { level: CurriculumLevel; release: ClassLevelRelease } = {
  level: {
    id: 'lvl-3',
    levelIndex: 3,
    termNumber: 2,
    title: 'Olive Grove',
    titleEl: 'Ελαιώνας',
    islandName: 'Grove',
    skillTopic: 'Animals',
    skillTopicEl: 'Ζώα',
    rewardGiftLabel: 'Olive',
    rewardGiftLabelEl: 'Ελιά',
  },
  release: {
    levelId: 'lvl-3',
    status: 'scheduled',
    releaseAt: '2026-10-14T08:00:00Z',
    dueAt: null,
    completedCount: 0,
    playingCount: 0,
  },
};

const samplePost: ClassStoryPost = {
  id: 'post-1',
  classroomId: 'class-1',
  authorName: 'Ms. Eleni',
  schoolName: 'St. Sophia School',
  message: 'Wonderful Greek reading today!',
  createdAtLabel: 'Today',
};

describe('OverviewBottomPanels', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders self-paced mode with and without pending invite code and handles balance toggles', () => {
    const onSelectTab = vi.fn<(next: ParentTab) => void>();
    const onUpdateFamilySettings = vi.fn<(patch: Partial<FamilySettings>) => void>();

    const { rerender } = render(
      <OverviewBottomPanels
        classroom={null}
        family={familyEnabled}
        pendingInviteCode="INV-9K2P"
        nextScheduled={null}
        skillSummary={[]}
        latestPost={null}
        onSelectTab={onSelectTab}
        onUpdateFamilySettings={onUpdateFamilySettings}
      />,
    );

    expect(screen.getByText('Family Self-Paced Mode')).toBeInTheDocument();
    expect(screen.getByText('INV-9K2P')).toBeInTheDocument();
    expect(screen.getByText('Gentle wind-down reminder enabled')).toBeInTheDocument();
    expect(screen.getByText('Switches to calm Odyssey Midnight fables')).toBeInTheDocument();
    expect(screen.getAllByTestId('balance-bar')).toHaveLength(3);

    fireEvent.click(screen.getByRole('button', { name: 'Connect a School Code' }));
    expect(onSelectTab).toHaveBeenCalledWith('school');

    fireEvent.click(
      screen.getByRole('switch', { name: 'Toggle Daily Screen Limit (30 min)' }),
    );
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ dailyLimitEnabled: false });

    fireEvent.click(
      screen.getByRole('switch', { name: 'Toggle Bedtime Story Mode (12h(19:30))' }),
    );
    expect(onUpdateFamilySettings).toHaveBeenCalledWith({ bedtimeModeEnabled: false });

    fireEvent.click(screen.getByRole('button', { name: 'Adjust Limits & Bedtime Schedule' }));
    expect(onSelectTab).toHaveBeenCalledWith('bedtime');

    rerender(
      <OverviewBottomPanels
        classroom={null}
        family={familyDisabled}
        pendingInviteCode={null}
        nextScheduled={null}
        skillSummary={[]}
        latestPost={null}
        onSelectTab={onSelectTab}
        onUpdateFamilySettings={onUpdateFamilySettings}
      />,
    );
    expect(screen.queryByText(/Invite code ready to link/i)).not.toBeInTheDocument();
    expect(screen.getByText('Limit paused by parent')).toBeInTheDocument();
    expect(screen.getByText('Automatic bedtime dimming off')).toBeInTheDocument();
  });

  it('renders connected classroom panel with scheduled unlock, skill badges, latest post, and empty fallbacks', () => {
    const onSelectTab = vi.fn<(next: ParentTab) => void>();
    const onUpdateFamilySettings = vi.fn<(patch: Partial<FamilySettings>) => void>();

    const { rerender } = render(
      <OverviewBottomPanels
        classroom={classroom}
        family={familyEnabled}
        pendingInviteCode={null}
        nextScheduled={scheduledUnlock}
        skillSummary={[
          ['Curiosity', 5],
          ['Kindness', 3],
        ]}
        latestPost={samplePost}
        onSelectTab={onSelectTab}
        onUpdateFamilySettings={onUpdateFamilySettings}
      />,
    );

    expect(screen.getByText('Updates from St. Sophia School')).toBeInTheDocument();
    expect(
      screen.getByText(/Next Unlock: Level 3 \(Olive Grove • Ελαιώνας\) — Formatted\(2026-10-14T08:00:00Z\)/),
    ).toBeInTheDocument();
    expect(screen.getByText('+5 Curiosity')).toBeInTheDocument();
    expect(screen.getByText('+3 Kindness')).toBeInTheDocument();
    expect(screen.getByText('“Wonderful Greek reading today!”')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: 'Code: MYT-4821' }));
    expect(onSelectTab).toHaveBeenCalledWith('school');

    fireEvent.click(screen.getByRole('button', { name: 'Open Full Class Story' }));
    expect(onSelectTab).toHaveBeenCalledWith('story');

    fireEvent.click(screen.getByRole('button', { name: 'Manage School Sync' }));
    expect(onSelectTab).toHaveBeenCalledWith('school');

    rerender(
      <OverviewBottomPanels
        classroom={classroom}
        family={familyEnabled}
        pendingInviteCode={null}
        nextScheduled={null}
        skillSummary={[]}
        latestPost={null}
        onSelectTab={onSelectTab}
        onUpdateFamilySettings={onUpdateFamilySettings}
      />,
    );
    expect(screen.getByText('All scheduled Term 2 islands are unlocked!')).toBeInTheDocument();
    expect(screen.getByText('No Laurel Points awarded yet.')).toBeInTheDocument();
    expect(screen.queryByText('“Wonderful Greek reading today!”')).not.toBeInTheDocument();
  });
});
