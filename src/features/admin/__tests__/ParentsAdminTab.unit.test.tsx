// @vitest-environment jsdom
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AdminDashboardData, AdminParentAccountRecord } from '../../../core/types';

const mockShowToast = vi.fn<(toast: { message: string; tone?: string }) => void>();
const mockWriteText = vi.fn<(text: string) => Promise<void>>();

vi.mock('lucide-react', () => {
  const Icon = (props: { className?: string }) => <svg className={props.className} />;
  return {
    Award: Icon,
    Check: Icon,
    ChevronDown: Icon,
    ChevronUp: Icon,
    Clock: Icon,
    Copy: Icon,
    Lock: Icon,
    Mail: Icon,
    Star: Icon,
    Users: Icon,
  };
});

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));

vi.mock('../../../core/types', () => ({
  inferSchoolTierFromAge: (age: number) => (age >= 13 ? 'gcse' : 'lower_school'),
}));

vi.mock('../../../store/useToastStore', () => ({
  showToast: (toast: { message: string; tone?: string }) => mockShowToast(toast),
}));

vi.mock('../adminUtils', () => ({
  TIER_LABELS: { lower_school: 'Lower School', middle_school: 'Middle School', gcse: 'GCSE' },
  formatShortDate: (iso?: string | null) => (iso ? iso.slice(0, 10) : '—'),
  getParentLinkStatus: (p: AdminParentAccountRecord) => ({
    label: p.childCount === 0 ? 'No Students Yet' : p.linkedChildCount > 0 ? 'School Linked' : 'Family Self-Paced',
    tone: p.childCount === 0 ? 'gold' : p.linkedChildCount > 0 ? 'olive' : 'cobalt',
  }),
  computeParentStats: () => ({
    totalParents: 3,
    totalStudents: 3,
    schoolLinkedStudents: 1,
    selfPacedStudents: 2,
    parentsWithSchoolLink: 1,
    selfPacedOnlyParents: 2,
    activeLast7Days: 2,
  }),
}));

import { ParentsAdminTab } from '../ParentsAdminTab';

const dashboard: AdminDashboardData = {
  schools: [],
  requests: [],
  summary: {
    totalSchools: 0,
    activeSchools: 0,
    trialSchools: 0,
    pausedSchools: 0,
    totalTeachers: 0,
    totalClassrooms: 0,
    totalStudents: 3,
    totalFamilies: 3,
    pendingRequests: 0,
  },
  parents: [
    {
      userId: 'p1',
      parentName: 'Maria Papadopoulou',
      email: 'maria@example.com',
      createdAt: '2026-01-01T00:00:00.000Z',
      lastSignInAt: '2026-02-01T00:00:00.000Z',
      hasParentPin: true,
      dailyLimitEnabled: true,
      dailyLimitMinutes: 30,
      childCount: 2,
      linkedChildCount: 1,
      selfPacedChildCount: 1,
      children: [
        {
          id: 'c1',
          displayName: 'Kostas',
          age: 8,
          classroomId: 'cls-1',
          schoolName: 'St. Sophia',
          className: 'Year 3',
          createdAt: '2026-01-02T00:00:00.000Z',
          lastActive: '2026-02-01T00:00:00.000Z',
          starBalance: 50,
          laurelPoints: 10,
          completedLevelsCount: 1,
          streakDays: 4,
        },
        {
          id: 'c2',
          displayName: 'Eleni',
          age: 14,
          classroomId: 'cls-2',
          schoolName: null,
          className: null,
          createdAt: '2026-01-03T00:00:00.000Z',
          lastActive: '2026-02-02T00:00:00.000Z',
          starBalance: 20,
          laurelPoints: 5,
          completedLevelsCount: 3,
          streakDays: 0,
        },
      ],
    },
    {
      userId: 'p2',
      parentName: 'Nikos',
      email: 'nikos@home.gr',
      createdAt: '2026-01-05T00:00:00.000Z',
      lastSignInAt: null,
      hasParentPin: false,
      dailyLimitEnabled: false,
      dailyLimitMinutes: 0,
      childCount: 1,
      linkedChildCount: 0,
      selfPacedChildCount: 1,
      children: [
        {
          id: 'c3',
          displayName: 'Zoe',
          age: 7,
          classroomId: null,
          schoolName: null,
          className: null,
          createdAt: '2026-01-05T00:00:00.000Z',
          lastActive: null,
          starBalance: 5,
          laurelPoints: 1,
          completedLevelsCount: 0,
          streakDays: 0,
        },
      ],
    },
    {
      userId: 'p3',
      parentName: '   ',
      email: '',
      createdAt: '2026-01-06T00:00:00.000Z',
      lastSignInAt: null,
      hasParentPin: false,
      dailyLimitEnabled: false,
      dailyLimitMinutes: 0,
      childCount: 0,
      linkedChildCount: 0,
      selfPacedChildCount: 0,
      children: [],
    },
  ],
};

describe('ParentsAdminTab', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: mockWriteText.mockResolvedValue(undefined) },
    });
  });

  afterEach(() => {
    cleanup();
    vi.useRealTimers();
  });

  it('renders loading state when loading and dashboard is null', () => {
    render(<ParentsAdminTab dashboard={null} loading />);
    expect(screen.getByText('Loading parent accounts...')).toBeTruthy();
  });

  it('renders empty state when dashboard has no parents (and singular account grammar)', () => {
    render(<ParentsAdminTab dashboard={{ ...dashboard, parents: [dashboard.parents[2]] }} loading={false} />);
    expect(screen.getByText('Showing 1 of 1 parent account')).toBeTruthy();
    expect(screen.getByText('No email on file')).toBeTruthy();
    expect(screen.getByText('This parent has not created any student profiles yet.')).toBeTruthy();
  });

  it('filters parents by search query and link filter dropdown', () => {
    render(<ParentsAdminTab dashboard={dashboard} loading={false} />);
    expect(screen.getByText('Showing 3 of 3 parent accounts')).toBeTruthy();
    expect(screen.getByText('St. Sophia — Year 3')).toBeTruthy();
    expect(screen.getByText('Linked Classroom')).toBeTruthy();
    expect(screen.getByText('1 level done')).toBeTruthy();
    expect(screen.getByText('4d streak')).toBeTruthy();
    expect(screen.getAllByText('No daily cap')).toHaveLength(2);
    expect(screen.getByText('30m/day')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter parent accounts'), {
      target: { value: 'linked' },
    });
    expect(screen.getByText('Showing 1 of 3 parent accounts')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter parent accounts'), {
      target: { value: 'self_paced' },
    });
    expect(screen.getByText('Nikos')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter parent accounts'), {
      target: { value: 'no_children' },
    });
    expect(screen.getByText('Showing 1 of 3 parent accounts')).toBeTruthy();

    fireEvent.change(screen.getByLabelText('Filter parent accounts'), {
      target: { value: 'all' },
    });
    fireEvent.change(screen.getByPlaceholderText('Search parent, email, student, school...'), {
      target: { value: 'year 3' },
    });
    expect(screen.getByText('Maria Papadopoulou')).toBeTruthy();
    expect(screen.queryByText('Nikos')).toBeNull();

    fireEvent.change(screen.getByPlaceholderText('Search parent, email, student, school...'), {
      target: { value: 'nonexistent-xyz' },
    });
    expect(screen.getByText('No matching parent accounts')).toBeTruthy();
  });

  it('toggles student list collapse and handles clipboard copy success and fallback toast', async () => {
    render(<ParentsAdminTab dashboard={dashboard} loading={false} />);

    fireEvent.click(screen.getAllByRole('button', { name: 'Hide Students' })[0]);
    expect(screen.getByRole('button', { name: 'Show Students (2)' })).toBeTruthy();
    expect(screen.queryByText('Kostas')).toBeNull();

    fireEvent.click(screen.getByRole('button', { name: 'Show Students (2)' }));
    expect(screen.getByText('Kostas')).toBeTruthy();

    const originalSetTimeout = window.setTimeout.bind(window);
    let timerCb: (() => void) | undefined;
    const setTimeoutSpy = vi.spyOn(window, 'setTimeout').mockImplementation((cb, ms) => {
      if (ms === 2000 && typeof cb === 'function') {
        timerCb = cb as () => void;
        return 0 as unknown as ReturnType<typeof window.setTimeout>;
      }
      return originalSetTimeout(cb, ms);
    });
    const copyButtons = screen.getAllByRole('button', { name: 'Copy' });
    fireEvent.click(copyButtons[0]);
    await waitFor(() => {
      expect(mockWriteText).toHaveBeenCalledWith('maria@example.com');
      expect(screen.getByText('Copied')).toBeTruthy();
    });
    act(() => {
      timerCb?.();
    });
    setTimeoutSpy.mockRestore();

    mockWriteText.mockRejectedValueOnce(new Error('Permission denied'));
    fireEvent.click(copyButtons[1]);
    await waitFor(() => {
      expect(mockShowToast).toHaveBeenCalledWith({
        message: 'Parent email: nikos@home.gr',
        tone: 'cobalt',
      });
    });
  });
});
