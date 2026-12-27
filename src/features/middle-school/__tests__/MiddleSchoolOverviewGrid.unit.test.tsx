// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { ChildProfile, Classroom, CurriculumLevel } from '../../../core/types';

const playSfxMock = vi.fn<(sfx: string) => void>();
const getAvailabilityMock = vi.fn<(lvl: CurriculumLevel) => string>(() => 'available');
const formatElMock = vi.fn<(d: string | null) => string | null>(() => null);
const formatEnMock = vi.fn<(d: string | null) => string | null>(() => null);

const { msLevels } = vi.hoisted(() => ({
  msLevels: [
    { id: 'ms-a', islandId: 'agora', levelIndex: 1, termNumber: 1, title: 'Articles 1', titleEl: 'Άρθρα 1', skillTopic: 'Nouns', skillTopicEl: 'Ουσιαστικά', category: 'middle_school' as const },
    { id: 'ms-b', islandId: 'agora', levelIndex: 2, termNumber: 1, title: 'Articles 2', titleEl: 'Άρθρα 2', skillTopic: 'Plural', skillTopicEl: 'Πληθυντικός', category: 'middle_school' as const },
    { id: 'ms-c', islandId: 'agora', levelIndex: 3, termNumber: 2, title: 'Articles 3', titleEl: 'Άρθρα 3', skillTopic: 'Cases', skillTopicEl: 'Πτώσεις', category: 'middle_school' as const },
    { id: 'ms-d', islandId: 'agora', levelIndex: 4, termNumber: 2, title: 'Articles 4', titleEl: 'Άρθρα 4', skillTopic: 'Adj', skillTopicEl: 'Επίθετα', category: 'middle_school' as const },
  ],
}));

vi.mock('lucide-react', () => ({
  BookOpen: () => <span />,
  Calendar: () => <span />,
  Check: () => <span />,
  Lock: () => <span />,
  Play: () => <span />,
  Sparkles: () => <span />,
  Star: () => <span />,
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
}));

vi.mock('../../../core/levelRelease', () => ({
  MIDDLE_SCHOOL_LEVELS: msLevels,
}));

vi.mock('../../../core/middleSchoolCurriculum', () => ({
  getMiddleSchoolGameKind: () => 'articles',
}));

vi.mock('../../../services/mythAudio', () => ({
  playTactileSfx: (sfx: string) => playSfxMock(sfx),
}));

vi.mock('../../../utils/dateFormatting', () => ({
  formatShortDateEl: (d: string | null) => formatElMock(d),
  formatShortDateEn: (d: string | null) => formatEnMock(d),
}));

vi.mock('../middleSchoolHelpers', () => ({
  GAME_GROUPS: [
    {
      kind: 'articles',
      emoji: '📚',
      titleEl: 'Άρθρα',
      titleEn: 'Articles',
      subtitleEn: 'Practice articles',
      accentBorder: 'border-sky-300',
      accentBg: 'bg-sky-100',
      accentText: 'text-sky-700',
    },
  ],
  getModuleAvailability: (lvl: CurriculumLevel) => getAvailabilityMock(lvl),
}));

import { MiddleSchoolOverviewGrid } from '../MiddleSchoolOverviewGrid';

const child: ChildProfile = {
  id: 'c1',
  displayName: 'Nikos',
  age: 10,
  classroomId: 'cls-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 10,
  laurelPoints: 4,
  dailyMinutesToday: 8,
  completedLevelIds: ['ms-a'],
  levelStars: { 'ms-a': 2 },
  unlockedGifts: [],
};

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'St. Sophia',
  className: 'Year 4',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-2222',
  activeTerm: 1,
  totalStudents: 12,
  connectedFamilies: 9,
  releases: {
    'ms-c': { levelId: 'ms-c', status: 'scheduled', releaseAt: '2026-12-30', dueAt: null },
    'ms-d': { levelId: 'ms-d', status: 'locked', releaseAt: null, dueAt: null },
  },
  students: [],
};

describe('MiddleSchoolOverviewGrid', () => {
  beforeEach(() => {
    playSfxMock.mockReset();
    getAvailabilityMock.mockReset().mockReturnValue('available');
    formatElMock.mockReset().mockReturnValue(null);
    formatEnMock.mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders family mode fallback greeting and empty school section hidden', () => {
    const onNavigate = vi.fn<(p: string) => void>();
    render(
      <MiddleSchoolOverviewGrid
        activeChild={null}
        classroom={null}
        isSchoolLinked={false}
        completedLevelIds={new Set()}
        completedCount={0}
        pinnedDueModules={[]}
        dueMap={new Map()}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText(/Γεια σου, Μικρέ Ήρωα!/)).toBeInTheDocument();
    expect(screen.getByText('0/4')).toBeInTheDocument();
    expect(screen.queryByText(/School Mode/i)).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Articles 1/i }));
    expect(playSfxMock).toHaveBeenCalledWith('pop');
    expect(onNavigate).toHaveBeenCalledWith('/kid/middle-school/ms-a');
  });

  it('renders school-linked empty due-next notice when no modules released yet', () => {
    render(
      <MiddleSchoolOverviewGrid
        activeChild={child}
        classroom={classroom}
        isSchoolLinked={true}
        completedLevelIds={new Set(['ms-a'])}
        completedCount={1}
        pinnedDueModules={[]}
        dueMap={new Map()}
        onNavigate={vi.fn<(p: string) => void>()}
      />,
    );

    expect(screen.getByText(/Γεια σου, Nikos!/)).toBeInTheDocument();
    expect(screen.getByText(/hasn't released any Middle School modules yet/i)).toBeInTheDocument();
  });

  it('renders pinned due badges, all module availability states, dates, and lock click SFX', () => {
    formatElMock.mockImplementation((d) => (d ? `EL:${d}` : null));
    formatEnMock.mockImplementation((d) => (d ? `EN:${d}` : null));

    const availabilityById: Record<string, string> = {
      'ms-a': 'completed',
      'ms-b': 'current',
      'ms-c': 'teacher_locked',
      'ms-d': 'sequence_locked',
    };
    getAvailabilityMock.mockImplementation((lvl) => availabilityById[lvl.id] ?? 'available');

    const pinned: DueAssignment[] = [
      { level: msLevels[0], release: { levelId: 'ms-a', status: 'unlocked', releaseAt: null, dueAt: '2026-12-20' }, dueAt: '2026-12-20', isCompleted: true, isOverdue: false },
      { level: msLevels[1], release: { levelId: 'ms-b', status: 'unlocked', releaseAt: null, dueAt: '2026-12-10' }, dueAt: '2026-12-10', isCompleted: false, isOverdue: true },
      { level: msLevels[2], release: { levelId: 'ms-c', status: 'unlocked', releaseAt: null, dueAt: null }, dueAt: null, isCompleted: false, isOverdue: false },
    ];
    const dueMap = new Map<string, DueAssignment>([['ms-b', pinned[1]]]);
    const onNavigate = vi.fn<(p: string) => void>();

    render(
      <MiddleSchoolOverviewGrid
        activeChild={child}
        classroom={classroom}
        isSchoolLinked={true}
        completedLevelIds={new Set(['ms-a'])}
        completedCount={1}
        pinnedDueModules={pinned}
        dueMap={dueMap}
        onNavigate={onNavigate}
      />,
    );

    expect(screen.getByText(/Ολοκληρώθηκε • Done/i)).toBeInTheDocument();
    expect(screen.getByText(/Εκπρόθεσμο • Overdue/i)).toBeInTheDocument();
    expect(screen.getByText(/Νέο • Due Next/i)).toBeInTheDocument();
    expect(screen.getByText(/Replayable/i)).toBeInTheDocument();
    expect(screen.getByText(/Play Now/i)).toBeInTheDocument();
    expect(screen.getByText(/Teacher Lock/i)).toBeInTheDocument();
    expect(screen.getByText(/Complete Previous/i)).toBeInTheDocument();
    expect(screen.getByText(/Unlocks EN:2026-12-30/i)).toBeInTheDocument();
    expect(screen.getByText(/Due EN:2026-12-10/i)).toBeInTheDocument();
    expect(screen.getByLabelText('2 stars')).toBeInTheDocument();

    // Pinned card click navigates
    const pinnedBtn = screen.getAllByRole('button', { name: /Articles 1/i })[0];
    fireEvent.click(pinnedBtn);
    expect(onNavigate).toHaveBeenCalledWith('/kid/middle-school/ms-a');

    // Locked card click plays lock SFX and does not navigate
    onNavigate.mockReset();
    fireEvent.click(screen.getByRole('button', { name: /Teacher Lock.*Articles 3/i }));
    expect(playSfxMock).toHaveBeenLastCalledWith('lock');
    expect(onNavigate).not.toHaveBeenCalled();
  });

  it('shows waiting for teacher release when teacher_locked without scheduled date', () => {
    getAvailabilityMock.mockReturnValue('teacher_locked');
    render(
      <MiddleSchoolOverviewGrid
        activeChild={child}
        classroom={{ ...classroom, releases: {} }}
        isSchoolLinked={true}
        completedLevelIds={new Set()}
        completedCount={0}
        pinnedDueModules={[]}
        dueMap={new Map()}
        onNavigate={vi.fn<(p: string) => void>()}
      />,
    );
    expect(screen.getAllByText('Waiting for teacher release').length).toBe(4);
  });
});
