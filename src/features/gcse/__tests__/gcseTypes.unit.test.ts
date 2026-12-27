import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DueAssignment } from '../../../core/levelRelease';
import type { Classroom, CurriculumLevel } from '../../../core/types';

const getDueNextMock = vi.fn<() => DueAssignment[]>();
const isReleaseActiveMock = vi.fn<(rel: unknown) => boolean>();

vi.mock('../../../core/gcseCurriculum', () => ({
  GCSE_ALL_LEVEL_IDS: ['gcse-theme-1', 'gcse-theme-2', 'gcse-verbs-present', 'gcse-exam-foundation'],
}));

vi.mock('../../../core/levelRelease', () => ({
  getDueNextAssignments: () => getDueNextMock(),
  isReleaseCurrentlyActive: (rel: unknown) => isReleaseActiveMock(rel),
}));

import {
  buildGcseCompletionState,
  getGcseDueAssignments,
  getMasteredGcseCount,
  getNextGcseDueLevelId,
  isGcseModuleUnlocked,
  scoreToStars,
} from '../gcseTypes';

const makeLevel = (id: string): CurriculumLevel => ({
  id,
  islandId: 'agora',
  levelIndex: 1,
  termNumber: 1,
  title: id,
  titleEl: id,
  skillTopic: 't',
  skillTopicEl: 't',
  category: 'gcse',
});

const classroom: Classroom = {
  id: 'cls-1',
  schoolName: 'Athens Academy',
  className: 'Year 10',
  teacherDisplayName: 'Mr. Nikos',
  classCode: 'MYT-9000',
  activeTerm: 1,
  totalStudents: 15,
  connectedFamilies: 12,
  releases: {
    'gcse-theme-2': { levelId: 'gcse-theme-2', status: 'unlocked', releaseAt: null, dueAt: null },
  },
  students: [],
};

describe('gcseTypes helpers', () => {
  beforeEach(() => {
    getDueNextMock.mockReset().mockReturnValue([]);
    isReleaseActiveMock.mockReset().mockReturnValue(false);
  });

  it('scoreToStars handles boundaries and non-finite values', () => {
    expect(scoreToStars(100)).toBe(3);
    expect(scoreToStars(85)).toBe(3);
    expect(scoreToStars(84)).toBe(2);
    expect(scoreToStars(60)).toBe(2);
    expect(scoreToStars(59)).toBe(1);
    expect(scoreToStars(0)).toBe(1);
    expect(scoreToStars(-10)).toBe(1);
    expect(scoreToStars(Number.NaN)).toBe(1);
    expect(scoreToStars(Number.POSITIVE_INFINITY)).toBe(1);
  });

  it('buildGcseCompletionState computes accuracy, clamps bounds, and handles zero/non-finite totals', () => {
    expect(
      buildGcseCompletionState({
        levelId: 'gcse-theme-1',
        correctCount: 9,
        totalCount: 10,
        gameMode: 'vocab',
        isHigher: true,
      }),
    ).toEqual({
      levelId: 'gcse-theme-1',
      correctCount: 9,
      totalCount: 10,
      accuracyPct: 90,
      stars: 3,
      isHigher: true,
    });

    expect(
      buildGcseCompletionState({
        levelId: 'gcse-theme-1',
        correctCount: 15,
        totalCount: 10,
        gameMode: 'vocab',
      }),
    ).toMatchObject({ correctCount: 10, totalCount: 10, accuracyPct: 100, stars: 3, isHigher: false });

    expect(
      buildGcseCompletionState({
        levelId: 'gcse-theme-1',
        correctCount: -5,
        totalCount: 10,
        gameMode: 'vocab',
      }),
    ).toMatchObject({ correctCount: 0, accuracyPct: 0, stars: 1 });

    expect(
      buildGcseCompletionState({
        levelId: 'gcse-theme-1',
        correctCount: Number.NaN,
        totalCount: 0,
        gameMode: 'vocab',
      }),
    ).toMatchObject({ correctCount: 0, totalCount: 0, accuracyPct: 100, stars: 3 });

    expect(
      buildGcseCompletionState({
        levelId: 'gcse-theme-1',
        correctCount: 3,
        totalCount: Number.NaN,
        gameMode: 'vocab',
      }),
    ).toMatchObject({ correctCount: 0, totalCount: 0, accuracyPct: 100, stars: 3 });
  });

  it('getGcseDueAssignments guards unlinked/null classroom and delegates when linked', () => {
    const completed = new Set(['gcse-theme-1']);
    expect(getGcseDueAssignments(false, classroom, completed)).toEqual([]);
    expect(getGcseDueAssignments(true, null, completed)).toEqual([]);
    expect(getDueNextMock).not.toHaveBeenCalled();

    const expected: DueAssignment[] = [
      { level: makeLevel('gcse-theme-2'), release: { levelId: 'gcse-theme-2', status: 'unlocked', releaseAt: null, dueAt: null }, isCompleted: false, isOverdue: false },
    ];
    getDueNextMock.mockReturnValueOnce(expected);
    expect(getGcseDueAssignments(true, { ...classroom, releases: undefined as unknown as Classroom['releases'] }, completed)).toBe(expected);
    expect(getDueNextMock).toHaveBeenCalledTimes(1);
  });

  it('isGcseModuleUnlocked supports replay, family open mode, and teacher release check', () => {
    const completed = new Set(['gcse-theme-1']);
    expect(isGcseModuleUnlocked('gcse-theme-1', completed, true, classroom)).toBe(true);
    expect(isGcseModuleUnlocked('gcse-theme-2', completed, false, classroom)).toBe(true);
    expect(isGcseModuleUnlocked('gcse-theme-2', completed, true, null)).toBe(true);

    isReleaseActiveMock.mockReturnValueOnce(true);
    expect(isGcseModuleUnlocked('gcse-theme-2', completed, true, classroom)).toBe(true);

    isReleaseActiveMock.mockReturnValueOnce(false);
    expect(isGcseModuleUnlocked('gcse-verbs-present', completed, true, classroom)).toBe(false);
  });

  it('getMasteredGcseCount and getNextGcseDueLevelId resolve next target accurately', () => {
    expect(getMasteredGcseCount(new Set(['gcse-theme-1', 'gcse-verbs-present', 'other']))).toBe(2);

    const due: DueAssignment[] = [
      { level: makeLevel('gcse-theme-1'), release: { levelId: 'gcse-theme-1', status: 'unlocked', releaseAt: null, dueAt: null }, isCompleted: true, isOverdue: false },
      { level: makeLevel('gcse-theme-2'), release: { levelId: 'gcse-theme-2', status: 'unlocked', releaseAt: null, dueAt: null }, isCompleted: false, isOverdue: false },
    ];
    expect(getNextGcseDueLevelId('gcse-theme-1', due, () => true)).toBe('gcse-theme-2');
    expect(getNextGcseDueLevelId(undefined, [], () => true)).toBeNull();
    expect(getNextGcseDueLevelId('gcse-theme-1', [], (id) => id === 'gcse-verbs-present')).toBe('gcse-verbs-present');
    expect(getNextGcseDueLevelId('gcse-exam-foundation', [], () => true)).toBeNull();
    expect(getNextGcseDueLevelId('unknown-id', [], () => true)).toBeNull();
  });
});
