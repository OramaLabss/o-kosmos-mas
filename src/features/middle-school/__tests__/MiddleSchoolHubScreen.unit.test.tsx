// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ButtonHTMLAttributes } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { ChildProfile, Classroom, CurriculumLevel } from '../../../core/types';

const navigateMock = vi.fn<(path: string) => void>();
let mockLevelId: string | undefined;
const toggleSoundMock = vi.fn<() => void>();
const completeLevelMock = vi.fn<(c: string, l: string, s: number) => void>();
const getDueMock = vi.fn<() => DueAssignment[]>();
const getAvailabilityMock = vi.fn<() => string>(() => 'available');
const getPinnedMock = vi.fn<() => DueAssignment[]>(() => []);
const getNextDueMock = vi.fn<() => CurriculumLevel | null>(() => null);

const { msLevels } = vi.hoisted(() => ({
  msLevels: [
    {
      id: 'ms-1',
      islandId: 'agora',
      levelIndex: 1,
      termNumber: 1,
      title: 'Articles 1',
      titleEl: 'Άρθρα 1',
      skillTopic: 'ο / η / το',
      skillTopicEl: 'ο / η / το',
      category: 'middle_school' as const,
    },
    {
      id: 'ms-2',
      islandId: 'agora',
      levelIndex: 2,
      termNumber: 1,
      title: 'Sentences 1',
      titleEl: 'Προτάσεις 1',
      skillTopic: 'SVO',
      skillTopicEl: 'SVO',
      category: 'middle_school' as const,
    },
  ],
}));

const storeState = {
  children: [] as ChildProfile[],
  activeChildId: '',
  classroom: null as Classroom | null,
  soundMuted: false,
  toggleSoundMuted: toggleSoundMock,
  completeLevel: completeLevelMock,
};

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
  useParams: () => ({ levelId: mockLevelId }),
}));

vi.mock('lucide-react', () => ({
  Lock: () => <span data-testid="icon-lock" />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythButton: ({ children, onClick }: ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button type="button" onClick={onClick}>{children}</button>
  ),
}));

vi.mock('../../../core/levelRelease', () => ({
  MIDDLE_SCHOOL_LEVELS: msLevels,
  getDueNextAssignments: () => getDueMock(),
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (s: typeof storeState) => T): T => selector(storeState),
}));

vi.mock('../middleSchoolHelpers', () => ({
  getModuleAvailability: () => getAvailabilityMock(),
  getPinnedDueModules: () => getPinnedMock(),
  getNextDueLevelAfterCurrent: () => getNextDueMock(),
}));

vi.mock('../MiddleSchoolHeader', () => ({
  MiddleSchoolHeader: (p: {
    activeLevel: CurriculumLevel | null;
    starBalance: number;
    soundMuted: boolean;
    onToggleSoundMuted: () => void;
    onNavigate: (path: string) => void;
  }) => (
    <div
      data-testid="ms-header"
      data-level={p.activeLevel?.id ?? ''}
      data-stars={String(p.starBalance)}
      data-muted={String(p.soundMuted)}
    >
      <button type="button" onClick={p.onToggleSoundMuted}>toggle-sound</button>
    </div>
  ),
}));

vi.mock('../MiddleSchoolOverviewGrid', () => ({
  MiddleSchoolOverviewGrid: (p: {
    isSchoolLinked: boolean;
    completedCount: number;
    pinnedDueModules: DueAssignment[];
    dueMap: Map<string, DueAssignment>;
  }) => (
    <div
      data-testid="ms-grid"
      data-linked={String(p.isSchoolLinked)}
      data-completed={String(p.completedCount)}
      data-due-size={String(p.dueMap.size)}
      data-pinned={String(p.pinnedDueModules.length)}
    />
  ),
}));

vi.mock('../MiddleSchoolGameRunner', () => ({
  MiddleSchoolGameRunner: (p: { activeLevel: CurriculumLevel; activeChild: ChildProfile | null }) => (
    <div data-testid="ms-runner" data-level={p.activeLevel.id} data-child={p.activeChild?.id ?? ''} />
  ),
}));

import { MiddleSchoolHubScreen } from '../MiddleSchoolHubScreen';

const child1: ChildProfile = {
  id: 'c1',
  displayName: 'Elena',
  age: 9,
  classroomId: 'cls-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 15,
  laurelPoints: 2,
  dailyMinutesToday: 5,
  completedLevelIds: ['ms-1'],
  levelStars: { 'ms-1': 3 },
  unlockedGifts: [],
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 4',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-1111',
  activeTerm: 1,
  totalStudents: 12,
  connectedFamilies: 10,
  releases: {},
  students: [],
};

describe('MiddleSchoolHubScreen', () => {
  beforeEach(() => {
    mockLevelId = undefined;
    navigateMock.mockReset();
    toggleSoundMock.mockReset();
    completeLevelMock.mockReset();
    getDueMock.mockReset().mockReturnValue([]);
    getAvailabilityMock.mockReset().mockReturnValue('available');
    getPinnedMock.mockReset().mockReturnValue([]);
    getNextDueMock.mockReset().mockReturnValue(null);
    storeState.children = [];
    storeState.activeChildId = '';
    storeState.classroom = null;
    storeState.soundMuted = false;
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders overview grid in family mode with no active child and forwards sound toggle', () => {
    render(<MiddleSchoolHubScreen />);

    expect(screen.getByTestId('ms-header')).toHaveAttribute('data-stars', '0');
    expect(screen.getByTestId('ms-header')).toHaveAttribute('data-level', '');
    expect(screen.getByTestId('ms-grid')).toHaveAttribute('data-linked', 'false');
    expect(screen.getByTestId('ms-grid')).toHaveAttribute('data-completed', '0');
    expect(getDueMock).not.toHaveBeenCalled();

    fireEvent.click(screen.getByText('toggle-sound'));
    expect(toggleSoundMock).toHaveBeenCalledTimes(1);
  });

  it('renders school-linked overview with due assignments when child falls back to children[0]', () => {
    const dueItem: DueAssignment = {
      level: msLevels[1],
      release: { levelId: 'ms-2', status: 'unlocked', releaseAt: null, dueAt: '2026-12-30' },
      isCompleted: false,
      isOverdue: false,
    };
    storeState.children = [child1];
    storeState.activeChildId = 'missing';
    storeState.classroom = classroom;
    getDueMock.mockReturnValue([dueItem]);
    getPinnedMock.mockReturnValue([dueItem]);

    render(<MiddleSchoolHubScreen />);
    expect(screen.getByTestId('ms-grid')).toHaveAttribute('data-linked', 'true');
    expect(screen.getByTestId('ms-grid')).toHaveAttribute('data-completed', '1');
    expect(screen.getByTestId('ms-grid')).toHaveAttribute('data-due-size', '1');
    expect(screen.getByTestId('ms-grid')).toHaveAttribute('data-pinned', '1');
  });

  it('renders locked guard for teacher_locked or sequence_locked levelId and navigates back', () => {
    mockLevelId = 'ms-2';
    storeState.children = [child1];
    storeState.activeChildId = 'c1';
    storeState.classroom = classroom;
    getAvailabilityMock.mockReturnValueOnce('teacher_locked');

    const r1 = render(<MiddleSchoolHubScreen />);
    expect(screen.getByText('Αυτή η ενότητα είναι κλειδωμένη')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /Back to Middle School Hub/i }));
    expect(navigateMock).toHaveBeenCalledWith('/kid/middle-school');
    r1.unmount();

    getAvailabilityMock.mockReturnValueOnce('sequence_locked');
    render(<MiddleSchoolHubScreen />);
    expect(screen.getByTestId('icon-lock')).toBeInTheDocument();
  });

  it('renders MiddleSchoolGameRunner for an unlocked levelId', () => {
    mockLevelId = 'ms-1';
    storeState.children = [child1];
    storeState.activeChildId = 'c1';
    getAvailabilityMock.mockReturnValue('completed');

    render(<MiddleSchoolHubScreen />);
    expect(screen.getByTestId('ms-runner')).toHaveAttribute('data-level', 'ms-1');
    expect(screen.getByTestId('ms-runner')).toHaveAttribute('data-child', 'c1');
  });
});
