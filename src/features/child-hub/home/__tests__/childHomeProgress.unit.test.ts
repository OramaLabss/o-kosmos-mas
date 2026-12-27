import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, Classroom, CurriculumLevel, LevelAvailability } from '../../../core/types';

const mockLevels = vi.hoisted((): CurriculumLevel[] => [
  {
    id: 'lvl-1',
    levelIndex: 1,
    termNumber: 1,
    title: 'Level 1',
    titleEl: 'Επίπεδο 1',
    skillTopic: 'Greetings',
    skillTopicEl: 'Χαιρετισμοί',
    islandName: 'Naxos',
    islandNameEl: 'Νάξος',
  },
  {
    id: 'lvl-2',
    levelIndex: 2,
    termNumber: 1,
    title: 'Level 2',
    titleEl: 'Επίπεδο 2',
    skillTopic: 'Numbers',
    skillTopicEl: 'Αριθμοί',
    islandName: 'Paros',
    islandNameEl: 'Πάρος',
  },
  {
    id: 'lvl-3',
    levelIndex: 3,
    termNumber: 1,
    title: 'Level 3',
    titleEl: 'Επίπεδο 3',
    skillTopic: 'Colors',
    skillTopicEl: 'Χρώματα',
    islandName: 'Santorini',
    islandNameEl: 'Σαντορίνη',
  },
]);

const resolveLevelStateMock = vi.hoisted(() =>
  vi.fn<
    (params: {
      classroomId: string | null;
      level: CurriculumLevel;
      completedLevelIds: Set<string>;
      prevLevelId?: string;
      classRelease?: unknown;
    }) => LevelAvailability
  >(),
);

vi.mock('../../../../core/levelRelease', () => ({
  CURRICULUM_LEVELS: mockLevels,
  resolveLevelState: resolveLevelStateMock,
}));

import { computeChildHomeProgress } from '../childHomeProgress';

function makeChild(overrides: Partial<ChildProfile> = {}): ChildProfile {
  return {
    id: 'child-1',
    displayName: 'Niko',
    age: 6,
    classroomId: null,
    wearable: 'laurel_wreath',
    companion: 'athena_owl',
    starBalance: 10,
    laurelPoints: 2,
    dailyMinutesToday: 5,
    completedLevelIds: [],
    levelStars: {},
    unlockedGifts: [],
    ...overrides,
  };
}

const sampleReleases: Classroom['releases'] = {
  'lvl-1': {
    levelId: 'lvl-1',
    status: 'unlocked',
    releaseAt: null,
    completedCount: 1,
    playingCount: 0,
  },
  'lvl-2': {
    levelId: 'lvl-2',
    status: 'unlocked',
    releaseAt: null,
    completedCount: 0,
    playingCount: 1,
  },
};

describe('computeChildHomeProgress', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns default level 1 with no unplayed unlocked level when activeChild is undefined', () => {
    const result = computeChildHomeProgress(undefined, sampleReleases);

    expect(result).toEqual({ currentLevel: 1, hasUnplayedUnlockedLevel: false });
    expect(resolveLevelStateMock).not.toHaveBeenCalled();
  });

  it('returns the current level and marks unplayed unlocked when a level is current', () => {
    resolveLevelStateMock.mockImplementation(({ level }) => {
      if (level.id === 'lvl-1') return 'completed';
      if (level.id === 'lvl-2') return 'current';
      return 'sequence_locked';
    });

    const child = makeChild({ completedLevelIds: ['lvl-1'] });
    const result = computeChildHomeProgress(child, sampleReleases);

    expect(result).toEqual({ currentLevel: 2, hasUnplayedUnlockedLevel: true });
    expect(resolveLevelStateMock).toHaveBeenCalledTimes(3);
    expect(resolveLevelStateMock).toHaveBeenNthCalledWith(1, {
      classroomId: null,
      level: mockLevels[0],
      completedLevelIds: new Set(['lvl-1']),
      prevLevelId: undefined,
      classRelease: undefined,
    });
    expect(resolveLevelStateMock).toHaveBeenNthCalledWith(2, {
      classroomId: null,
      level: mockLevels[1],
      completedLevelIds: new Set(['lvl-1']),
      prevLevelId: 'lvl-1',
      classRelease: undefined,
    });
  });

  it('passes classroom release data only when the child belongs to a classroom', () => {
    resolveLevelStateMock.mockReturnValue('teacher_locked');
    const child = makeChild({ classroomId: 'class-42' });

    computeChildHomeProgress(child, sampleReleases);

    expect(resolveLevelStateMock).toHaveBeenNthCalledWith(1, {
      classroomId: 'class-42',
      level: mockLevels[0],
      completedLevelIds: new Set(),
      prevLevelId: undefined,
      classRelease: sampleReleases['lvl-1'],
    });
    expect(resolveLevelStateMock).toHaveBeenNthCalledWith(3, {
      classroomId: 'class-42',
      level: mockLevels[2],
      completedLevelIds: new Set(),
      prevLevelId: 'lvl-2',
      classRelease: undefined,
    });
  });

  it('handles classroom child with undefined releases safely', () => {
    resolveLevelStateMock.mockReturnValue('teacher_locked');
    const child = makeChild({ classroomId: 'class-42' });

    const result = computeChildHomeProgress(child, undefined);

    expect(result).toEqual({ currentLevel: 1, hasUnplayedUnlockedLevel: false });
    expect(resolveLevelStateMock).toHaveBeenNthCalledWith(1, {
      classroomId: 'class-42',
      level: mockLevels[0],
      completedLevelIds: new Set(),
      prevLevelId: undefined,
      classRelease: undefined,
    });
  });

  it('prefers a later current level over an earlier unlocked level', () => {
    resolveLevelStateMock.mockImplementation(({ level }) => {
      if (level.id === 'lvl-1') return 'unlocked';
      if (level.id === 'lvl-2') return 'current';
      return 'unlocked';
    });

    const result = computeChildHomeProgress(makeChild(), undefined);

    expect(result).toEqual({ currentLevel: 2, hasUnplayedUnlockedLevel: true });
  });

  it('keeps the first unlocked level when no level has state current', () => {
    resolveLevelStateMock.mockImplementation(({ level }) => {
      if (level.id === 'lvl-1') return 'teacher_locked';
      if (level.id === 'lvl-2') return 'unlocked';
      return 'unlocked';
    });

    const result = computeChildHomeProgress(makeChild({ classroomId: 'class-1' }), sampleReleases);

    expect(result).toEqual({ currentLevel: 2, hasUnplayedUnlockedLevel: true });
  });

  it('falls back to completedLevelIds.length + 1 clamped to curriculum length when no level is unlocked', () => {
    resolveLevelStateMock.mockReturnValue('completed');

    const oneDone = computeChildHomeProgress(makeChild({ completedLevelIds: ['lvl-1'] }), undefined);
    expect(oneDone).toEqual({ currentLevel: 2, hasUnplayedUnlockedLevel: false });

    const allDone = computeChildHomeProgress(
      makeChild({ completedLevelIds: ['lvl-1', 'lvl-2', 'lvl-3', 'lvl-4'] }),
      undefined,
    );
    expect(allDone).toEqual({ currentLevel: 3, hasUnplayedUnlockedLevel: false });
  });
});
