// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { ChildProfile, Classroom, WeeklyQuest } from '../../../core/types';

interface MockStoreState {
  children: ChildProfile[];
  activeChildId: string | null;
  classroom: Classroom | null;
  weeklyQuests: WeeklyQuest[];
  soundMuted: boolean;
  toggleSoundMuted: () => void;
}

const navigateMock = vi.hoisted(() => vi.fn<(path: string) => void>());
const toggleSoundMutedMock = vi.hoisted(() => vi.fn<() => void>());
const computeChildHomeProgressMock = vi.hoisted(() =>
  vi.fn<
    (child: ChildProfile | undefined, releases: Classroom['releases'] | undefined) => {
      currentLevel: number;
      hasUnplayedUnlockedLevel: boolean;
    }
  >(() => ({ currentLevel: 3, hasUnplayedUnlockedLevel: true })),
);

let storeState: MockStoreState = {
  children: [],
  activeChildId: null,
  classroom: null,
  weeklyQuests: [],
  soundMuted: false,
  toggleSoundMuted: toggleSoundMutedMock,
};

let capturedDueHandlers: {
  onOpenAssignment?: (item: DueAssignment) => void;
  onReplayLetters?: () => void;
} = {};
let capturedWeeklyQuestHandler: (() => void) | undefined;

vi.mock('react-router-dom', () => ({
  useNavigate: () => navigateMock,
}));

vi.mock('../../../store/usePlatformStore', () => ({
  usePlatformStore: <T,>(selector: (state: MockStoreState) => T): T => selector(storeState),
}));

vi.mock('../home/ChildHomeBackdrop', () => ({
  ChildHomeBackdrop: () => <div data-testid="child-home-backdrop" />,
}));

vi.mock('../home/ChildTopBar', () => ({
  ChildTopBar: ({
    activeChild,
    currentLevel,
    soundMuted,
    onSwitchProfile,
    onToggleSoundMuted,
  }: {
    activeChild: ChildProfile;
    currentLevel: number;
    soundMuted: boolean;
    onSwitchProfile: () => void;
    onToggleSoundMuted: () => void;
  }) => (
    <div
      data-testid="child-top-bar"
      data-child={activeChild.displayName}
      data-level={String(currentLevel)}
      data-muted={String(soundMuted)}
    >
      <button type="button" onClick={onSwitchProfile}>
        switch-profile
      </button>
      <button type="button" onClick={onToggleSoundMuted}>
        toggle-sound
      </button>
    </div>
  ),
}));

vi.mock('../home/HeroWelcomeBanner', () => ({
  HeroWelcomeBanner: ({
    childName,
    onOpenAlphabet,
  }: {
    childName: string;
    onOpenAlphabet: () => void;
  }) => (
    <div data-testid="hero-welcome-banner" data-name={childName}>
      <button type="button" onClick={onOpenAlphabet}>
        open-alphabet
      </button>
    </div>
  ),
}));

vi.mock('../home/DueHomeworkStrip', () => ({
  DueHomeworkStrip: ({
    classroomId,
    onOpenAssignment,
    onReplayLetters,
  }: {
    classroomId?: string;
    onOpenAssignment: (item: DueAssignment) => void;
    onReplayLetters: () => void;
  }) => {
    capturedDueHandlers = { onOpenAssignment, onReplayLetters };
    return (
      <div data-testid="due-homework-strip" data-classroom={classroomId ?? ''}>
        <button type="button" onClick={onReplayLetters}>
          replay-letters
        </button>
      </div>
    );
  },
}));

vi.mock('../home/WeeklyQuestBanner', () => ({
  WeeklyQuestBanner: ({
    quest,
    schoolName,
    onPlayQuest,
  }: {
    quest: WeeklyQuest;
    schoolName?: string;
    onPlayQuest: () => void;
  }) => {
    capturedWeeklyQuestHandler = onPlayQuest;
    return (
      <div
        data-testid="weekly-quest-banner"
        data-quest={quest.id}
        data-school={schoolName ?? ''}
      >
        <button type="button" onClick={onPlayQuest}>
          play-quest
        </button>
      </div>
    );
  },
}));

vi.mock('../home/ChildActivityGrid', () => ({
  ChildActivityGrid: ({
    currentLevel,
    hasUnplayedUnlockedLevel,
    hasVillageGifts,
    onNavigate,
  }: {
    currentLevel: number;
    hasUnplayedUnlockedLevel: boolean;
    hasVillageGifts: boolean;
    onNavigate: (path: string) => void;
  }) => (
    <div
      data-testid="child-activity-grid"
      data-level={String(currentLevel)}
      data-new={String(hasUnplayedUnlockedLevel)}
      data-gifts={String(hasVillageGifts)}
    >
      <button type="button" onClick={() => onNavigate('/kid/village')}>
        go-village
      </button>
    </div>
  ),
}));

vi.mock('../home/childHomeProgress', () => ({
  computeChildHomeProgress: computeChildHomeProgressMock,
}));

import { ChildHomeScreen } from '../ChildHomeScreen';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Maria',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 15,
    laurelPoints: 3,
    dailyMinutesToday: 8,
    completedLevelIds: ['lvl-1'],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

function makeQuest(overrides: Partial<WeeklyQuest> = {}): WeeklyQuest {
  return {
    id: 'q-1',
    classroomId: 'class-1',
    questType: 'story',
    targetId: 'tortoise-and-hare',
    titleEl: 'Μύθος',
    titleEn: 'Fable',
    startsOn: '2026-12-21',
    endsOn: '2026-12-28',
    createdAt: '2026-12-21T00:00:00Z',
    ...overrides,
  };
}

function makeDueItem(category: DueAssignment['category'], id = 'item-1'): DueAssignment {
  return {
    level: {
      id,
      levelIndex: 1,
      termNumber: 1,
      title: 'Title',
      titleEl: 'Τίτλος',
      skillTopic: 'Topic',
      skillTopicEl: 'Θέμα',
      islandName: 'Naxos',
      islandNameEl: 'Νάξος',
    },
    release: {
      levelId: id,
      status: 'unlocked',
      releaseAt: null,
      completedCount: 0,
      playingCount: 0,
    },
    category,
    isLatestRelease: true,
    isCompleted: false,
    isOverdue: false,
    releaseAt: null,
    dueAt: null,
  };
}

const sampleClassroom: Classroom = {
  id: 'class-1',
  schoolName: 'Parthenon School',
  className: 'Year 1',
  teacherDisplayName: 'Mrs. Anna',
  classCode: 'XYZ999',
  activeTerm: 1,
  totalStudents: 12,
  connectedFamilies: 10,
  releases: {},
  students: [],
};

describe('ChildHomeScreen', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    capturedDueHandlers = {};
    capturedWeeklyQuestHandler = undefined;
    computeChildHomeProgressMock.mockReturnValue({
      currentLevel: 3,
      hasUnplayedUnlockedLevel: true,
    });
    storeState = {
      children: [],
      activeChildId: null,
      classroom: null,
      weeklyQuests: [],
      soundMuted: false,
      toggleSoundMuted: toggleSoundMutedMock,
    };
  });

  afterEach(() => {
    cleanup();
  });

  it('returns null when there are no child profiles in the store', () => {
    const { container } = render(<ChildHomeScreen />);
    expect(container.firstChild).toBeNull();
  });

  it('falls back to the first child for guest/self-paced mode and hides the weekly quest banner', () => {
    storeState = {
      ...storeState,
      children: [makeChild({ id: 'first', displayName: 'Elena', unlockedGifts: ['gift-1'] })],
      activeChildId: 'missing-id',
      classroom: sampleClassroom,
      weeklyQuests: [makeQuest()],
    };

    render(<ChildHomeScreen />);

    expect(screen.getByTestId('child-home-backdrop')).toBeTruthy();
    expect(screen.getByTestId('child-top-bar').getAttribute('data-child')).toBe('Elena');
    expect(screen.getByTestId('hero-welcome-banner').getAttribute('data-name')).toBe('Elena');
    expect(screen.getByTestId('due-homework-strip').getAttribute('data-classroom')).toBe('');
    expect(screen.queryByTestId('weekly-quest-banner')).toBeNull();
    expect(screen.getByTestId('child-activity-grid').getAttribute('data-gifts')).toBe('true');

    fireEvent.click(screen.getByRole('button', { name: 'switch-profile' }));
    fireEvent.click(screen.getByRole('button', { name: 'toggle-sound' }));
    fireEvent.click(screen.getByRole('button', { name: 'open-alphabet' }));
    fireEvent.click(screen.getByRole('button', { name: 'replay-letters' }));
    fireEvent.click(screen.getByRole('button', { name: 'go-village' }));

    expect(toggleSoundMutedMock).toHaveBeenCalledTimes(1);
    expect(navigateMock.mock.calls).toEqual([
      ['/profiles'],
      ['/kid/alphabet'],
      ['/kid/alphabet'],
      ['/kid/village'],
    ]);
  });

  it('routes due assignments accurately for every homework category', () => {
    storeState = {
      ...storeState,
      children: [makeChild({ id: 'c-1', classroomId: 'class-1' })],
      activeChildId: 'c-1',
      classroom: sampleClassroom,
    };

    render(<ChildHomeScreen />);

    capturedDueHandlers.onOpenAssignment?.(makeDueItem('middle_school', 'ms-1'));
    capturedDueHandlers.onOpenAssignment?.(makeDueItem('gcse', 'gcse-1'));
    capturedDueHandlers.onOpenAssignment?.(makeDueItem('alphabet', 'alpha-1'));
    capturedDueHandlers.onOpenAssignment?.(makeDueItem('odyssey', 'lvl-2'));
    capturedDueHandlers.onOpenAssignment?.(makeDueItem('words', 'words-1'));
    capturedDueHandlers.onOpenAssignment?.(makeDueItem('spelling', 'spell-1'));

    expect(navigateMock.mock.calls).toEqual([
      ['/kid/middle-school/ms-1'],
      ['/kid/gcse/gcse-1'],
      ['/kid/alphabet/alpha-1'],
      ['/kid/map'],
      ['/kid/games'],
      ['/kid/games'],
    ]);
  });

  it('renders WeeklyQuestBanner for classroom child and navigates according to questType', () => {
    storeState = {
      ...storeState,
      children: [makeChild({ id: 'c-1', classroomId: 'class-1' })],
      activeChildId: 'c-1',
      classroom: sampleClassroom,
      weeklyQuests: [makeQuest({ questType: 'story' })],
    };

    const { rerender } = render(<ChildHomeScreen />);
    expect(screen.getByTestId('weekly-quest-banner').getAttribute('data-school')).toBe(
      'Parthenon School',
    );
    fireEvent.click(screen.getByRole('button', { name: 'play-quest' }));

    storeState = {
      ...storeState,
      weeklyQuests: [makeQuest({ questType: 'mini_game', targetId: 'listen_match' })],
    };
    rerender(<ChildHomeScreen />);
    capturedWeeklyQuestHandler?.();

    storeState = {
      ...storeState,
      weeklyQuests: [makeQuest({ questType: 'odyssey_level', targetId: 'level-3' })],
    };
    rerender(<ChildHomeScreen />);
    capturedWeeklyQuestHandler?.();

    expect(navigateMock.mock.calls).toEqual([
      ['/kid/stories'],
      ['/kid/games?game=listen_match'],
      ['/kid/map'],
    ]);
  });
});
