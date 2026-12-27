// @vitest-environment jsdom
import '@testing-library/jest-dom/vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type {
  ChildProfile,
  ClassLevelRelease,
  ClassStoryPost,
  Classroom,
  CurriculumLevel,
  FamilySettings,
  LaurelPointEvent,
  LaurelSkill,
  WeeklyQuest,
} from '../../../core/types';
import type { WordMasterySummary } from '../../../core/wordMasteryInsights';
import type { ParentTab } from '../parentPortalConstants';

let mockLevels: {
  id: string;
  levelIndex: number;
  title: string;
  titleEl: string;
  skillTopic: string;
  skillTopicEl: string;
}[] = [];

const getNextScheduledMock = vi.fn<
  (
    releases: Record<string, ClassLevelRelease>,
  ) => { level: CurriculumLevel; release: ClassLevelRelease } | null
>();

vi.mock('lucide-react', () => ({
  Award: () => <span data-testid="icon-award" />,
  Compass: () => <span data-testid="icon-compass" />,
  Plus: () => <span data-testid="icon-plus" />,
  School: () => <span data-testid="icon-school" />,
}));

vi.mock('../../../components/ui/WordMasteryPanel', () => ({
  WordMasteryPanel: ({
    subjectName,
    loading,
    headerRight,
  }: {
    summary: WordMasterySummary;
    subjectName: string;
    loading: boolean;
    headerRight?: ReactNode;
  }) => (
    <div data-testid="word-mastery-panel" data-loading={String(loading)}>
      <span>{subjectName}</span>
      {headerRight}
    </div>
  ),
}));

vi.mock('../../../components/ui/MythPrimitives', () => ({
  GreekWordChip: ({ audioId }: { audioId: string }) => (
    <span data-testid={`word-chip-${audioId}`}>{audioId}</span>
  ),
  MythAvatar: ({ name }: { name: string }) => <div data-testid={`avatar-${name}`} />,
  MythBadge: ({ children }: { children: ReactNode }) => <span>{children}</span>,
  MythButton: ({ children, onClick }: { children: ReactNode; onClick?: () => void }) => (
    <button type="button" onClick={onClick}>
      {children}
    </button>
  ),
  MythCard: ({
    children,
    onClick,
    ariaLabel,
  }: {
    children: ReactNode;
    interactive?: boolean;
    onClick?: () => void;
    ariaLabel?: string;
  }) =>
    onClick ? (
      <div role="button" tabIndex={0} aria-label={ariaLabel} onClick={onClick}>
        {children}
      </div>
    ) : (
      <div>{children}</div>
    ),
  getWearableLabel: (w: string) => `W:${w}`,
  getCompanionLabel: (c: string) => `C:${c}`,
  getCompanionLabelEl: (c: string) => `CEl:${c}`,
}));

vi.mock('../../../core/greekAudioCatalog', () => ({
  WEEKLY_PRACTICE_WORDS: ['word_gata', 'word_milo'],
}));

vi.mock('../../../core/levelRelease', () => ({
  get CURRICULUM_LEVELS() {
    return mockLevels;
  },
  getNextScheduledRelease: (r: Record<string, ClassLevelRelease>) => getNextScheduledMock(r),
}));

vi.mock('../parentPortalConstants', () => ({
  WEARABLE_EL: {
    laurel_wreath: 'Δάφνινο Στεφάνι',
    hermes_cap: 'Καπέλο Ερμή',
    sun_crown: 'Στέμμα Ήλιου',
    aegean_cap: 'Ναύτης Αιγαίου',
  },
  getChildCurrentLevel: () => ({
    id: 'lvl-1',
    levelIndex: 1,
    title: 'Harbor',
    titleEl: 'Λιμάνι',
    skillTopic: 'Greetings',
    skillTopicEl: 'Χαιρετισμοί',
  }),
}));

vi.mock('../ParentWidgets', () => ({
  CompassBadgeIcon: () => <span data-testid="compass-badge-icon" />,
}));

vi.mock('../OverviewBottomPanels', () => ({
  OverviewBottomPanels: ({
    skillSummary,
    latestPost,
  }: {
    skillSummary: [LaurelSkill, number][];
    latestPost: ClassStoryPost | null;
  }) => (
    <div data-testid="bottom-panels">
      <span data-testid="skills-json">{JSON.stringify(skillSummary)}</span>
      <span data-testid="latest-post">{latestPost?.id ?? 'none'}</span>
    </div>
  ),
}));

import { OverviewTab } from '../OverviewTab';

const family: FamilySettings = {
  parentName: 'Maria',
  dailyLimitEnabled: true,
  dailyLimitMinutes: 30,
  bedtimeModeEnabled: true,
  bedtimeStoryTime: '19:30',
};

const emptyMastery: WordMasterySummary = {
  totalWordTaps: 0,
  uniqueWordsPractised: 0,
  masteredCount: 0,
  practisingCount: 0,
  topWords: [],
  focusWords: [],
  allWords: [],
};

const classroom: Classroom = {
  id: 'class-1',
  schoolName: 'St. Sophia School',
  className: 'Year 1',
  teacherDisplayName: 'Ms. Eleni',
  classCode: 'MYT-4821',
  activeTerm: 1,
  totalStudents: 10,
  connectedFamilies: 8,
  releases: {},
  students: [],
};

const child1: ChildProfile = {
  id: 'child-1',
  displayName: 'Elena',
  age: 6,
  classroomId: 'class-1',
  wearable: 'laurel_wreath',
  companion: 'athena_owl',
  starBalance: 12,
  laurelPoints: 8,
  dailyMinutesToday: 15,
  completedLevelIds: ['lvl-1'],
  levelStars: { 'lvl-1': 3 },
  unlockedGifts: [],
};

const child2: ChildProfile = {
  id: 'child-2',
  displayName: 'Nikos',
  age: 8,
  classroomId: null,
  wearable: 'hermes_cap',
  companion: 'baby_pegasus',
  starBalance: 5,
  laurelPoints: 2,
  dailyMinutesToday: 10,
  completedLevelIds: [],
  levelStars: {},
  unlockedGifts: [],
};

describe('OverviewTab', () => {
  beforeEach(() => {
    mockLevels = [
      {
        id: 'lvl-1',
        levelIndex: 1,
        title: 'Harbor',
        titleEl: 'Λιμάνι',
        skillTopic: 'Greetings',
        skillTopicEl: 'Χαιρετισμοί',
      },
      {
        id: 'lvl-2',
        levelIndex: 2,
        title: 'Agora',
        titleEl: 'Αγορά',
        skillTopic: 'Food',
        skillTopicEl: 'Φαγητό',
      },
    ];
    getNextScheduledMock.mockReset().mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('renders empty explorer state, hides weekly quests & word mastery when unlinked/empty, and opens add modal', () => {
    const onOpenAddModal = vi.fn<() => void>();
    render(
      <OverviewTab
        hasLinkedSchool={false}
        classroom={null}
        weeklyQuests={[]}
        childrenList={[]}
        activeChild={null}
        activeChildWordMastery={emptyMastery}
        loadingWordMastery={false}
        family={family}
        pendingInviteCode={null}
        laurelEvents={[]}
        classStoryPosts={[]}
        onSelectChild={vi.fn<(id: string) => void>()}
        onSelectTab={vi.fn<(t: ParentTab) => void>()}
        onOpenAddModal={onOpenAddModal}
        onUpdateFamilySettings={vi.fn<(p: Partial<FamilySettings>) => void>()}
      />,
    );

    expect(screen.getByText('0 profiles')).toBeInTheDocument();
    expect(screen.getByText('No explorer profiles yet')).toBeInTheDocument();
    expect(screen.queryByTestId('word-mastery-panel')).not.toBeInTheDocument();
    expect(screen.getByTestId('word-chip-word_gata')).toBeInTheDocument();
    expect(screen.getByTestId('latest-post')).toHaveTextContent('none');

    fireEvent.click(screen.getByRole('button', { name: 'Add Your First Child' }));
    expect(onOpenAddModal).toHaveBeenCalledTimes(1);
  });

  it('renders weekly quests across quest types, classroom fallbacks, and single-child profile with empty CURRICULUM_LEVELS guard', () => {
    mockLevels = [];
    const singleQuest: WeeklyQuest[] = [
      {
        id: 'q-1',
        classroomId: 'class-1',
        questType: 'story',
        targetId: 'tortoise_hare',
        titleEn: 'The Tortoise & Hare',
        titleEl: 'Χελώνα και Λαγός',
        teacherNote: 'Read before Friday',
        startsOn: '2026-10-01',
        endsOn: '2026-10-07',
      },
    ];

    render(
      <OverviewTab
        hasLinkedSchool={true}
        classroom={null}
        weeklyQuests={singleQuest}
        childrenList={[child1]}
        activeChild={child1}
        activeChildWordMastery={emptyMastery}
        loadingWordMastery={true}
        family={family}
        pendingInviteCode={null}
        laurelEvents={[]}
        classStoryPosts={[]}
        onSelectChild={vi.fn<(id: string) => void>()}
        onSelectTab={vi.fn<(t: ParentTab) => void>()}
        onOpenAddModal={vi.fn<() => void>()}
        onUpdateFamilySettings={vi.fn<(p: Partial<FamilySettings>) => void>()}
      />,
    );

    expect(screen.getByText(/This Week's Class Quest/)).toBeInTheDocument();
    expect(screen.getByText('Pinned by your teacher for class')).toBeInTheDocument();
    expect(screen.getByText('1 Active Quest')).toBeInTheDocument();
    expect(screen.getByText("Aesop's Fable")).toBeInTheDocument();
    expect(screen.getByText('Teacher note: “Read before Friday”')).toBeInTheDocument();
    expect(screen.getByText('1 profile')).toBeInTheDocument();
    expect(screen.getByText('School Classroom Linked')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Choose child for word mastery insights'),
    ).not.toBeInTheDocument();
  });

  it('renders multi-child list, child selector, multi-quest types, laurel aggregation, and card click navigation', () => {
    const onSelectChild = vi.fn<(id: string) => void>();
    const onSelectTab = vi.fn<(t: ParentTab) => void>();
    const quests: WeeklyQuest[] = [
      {
        id: 'q-game',
        classroomId: 'class-1',
        questType: 'mini_game',
        targetId: 'listen_match',
        titleEn: 'Listen & Match',
        titleEl: 'Άκου & Ταίριαξε',
        teacherNote: null,
        startsOn: '2026-10-01',
        endsOn: '2026-10-08',
      },
      {
        id: 'q-lvl',
        classroomId: 'class-1',
        questType: 'level',
        targetId: 'lvl-1',
        titleEn: 'Harbor Welcome',
        titleEl: 'Λιμάνι',
        teacherNote: null,
        startsOn: '2026-10-01',
        endsOn: '2026-10-09',
      },
    ];
    const laurels: LaurelPointEvent[] = [
      {
        id: 'e-1',
        childId: 'child-1',
        childName: 'Elena',
        skillName: 'Curiosity',
        points: 2,
        note: 'n',
        createdAtLabel: 'now',
      },
      {
        id: 'e-2',
        childId: 'child-1',
        childName: 'Elena',
        skillName: 'Curiosity',
        points: 3,
        note: 'n',
        createdAtLabel: 'now',
      },
      {
        id: 'e-3',
        childId: 'child-1',
        childName: 'Elena',
        skillName: 'ExtraSkill' as unknown as LaurelSkill,
        points: 1,
        note: 'n',
        createdAtLabel: 'now',
      },
    ];
    const posts: ClassStoryPost[] = [
      {
        id: 'p-99',
        classroomId: 'class-1',
        authorName: 'Ms. Eleni',
        schoolName: 'St. Sophia School',
        message: 'Bravo!',
        createdAtLabel: 'Today',
      },
    ];

    render(
      <OverviewTab
        hasLinkedSchool={true}
        classroom={classroom}
        weeklyQuests={quests}
        childrenList={[child1, child2]}
        activeChild={child1}
        activeChildWordMastery={emptyMastery}
        loadingWordMastery={false}
        family={family}
        pendingInviteCode={null}
        laurelEvents={laurels}
        classStoryPosts={posts}
        onSelectChild={onSelectChild}
        onSelectTab={onSelectTab}
        onOpenAddModal={vi.fn<() => void>()}
        onUpdateFamilySettings={vi.fn<(p: Partial<FamilySettings>) => void>()}
      />,
    );

    expect(screen.getByText(/St\. Sophia School Weekly Quest/)).toBeInTheDocument();
    expect(screen.getByText('2 Active Quests')).toBeInTheDocument();
    expect(screen.getByText('Greek Mini-Game')).toBeInTheDocument();
    expect(screen.getByText('Odyssey Island')).toBeInTheDocument();
    expect(screen.getByText('Linked: St. Sophia School (Ms. Eleni)')).toBeInTheDocument();
    expect(screen.getByText('Family Self-Paced Mode')).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole('button', { name: "View Nikos's profile and progress" }),
    );
    expect(onSelectChild).toHaveBeenCalledWith('child-2');
    expect(onSelectTab).toHaveBeenCalledWith('children');

    fireEvent.change(screen.getByLabelText('Choose child for word mastery insights'), {
      target: { value: 'child-2' },
    });
    expect(onSelectChild).toHaveBeenCalledWith('child-2');

    expect(screen.getByTestId('skills-json')).toHaveTextContent('[["Curiosity",5],["ExtraSkill",1]]');
    expect(screen.getByTestId('latest-post')).toHaveTextContent('p-99');
    expect(getNextScheduledMock).toHaveBeenCalledWith(classroom.releases);
  });
});
