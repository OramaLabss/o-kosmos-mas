import { describe, expect, it } from 'vitest';
import {
  AESOP_FABLES,
  ALL_RELEASEABLE_LEVELS,
  ALPHABET_LEVELS,
  CURRICULUM_LEVELS,
  SPELLING_LEVELS,
  WORDS_LEVELS,
  getDueNextAssignments,
  getNextScheduledRelease,
  isReleaseCurrentlyActive,
  resolveLevelState,
} from '../levelRelease';
import type { ClassLevelRelease } from '../types';

describe('resolveLevelState — dual-mode progression engine', () => {
  const level1 = CURRICULUM_LEVELS[0];
  const level2 = CURRICULUM_LEVELS[1];
  const level5 = CURRICULUM_LEVELS[4];
  const level6 = CURRICULUM_LEVELS[5];

  it('unlocks level 1 in Family Self-Paced mode and locks later levels sequentially', () => {
    const emptyDone = new Set<string>();
    expect(
      resolveLevelState({
        classroomId: null,
        level: level1,
        completedLevelIds: emptyDone,
      }),
    ).toBe('current');

    expect(
      resolveLevelState({
        classroomId: null,
        level: level2,
        completedLevelIds: emptyDone,
        prevLevelId: level1.id,
      }),
    ).toBe('sequence_locked');
  });

  it('unlocks the next level in Family Self-Paced mode once the previous level is completed', () => {
    const done1 = new Set<string>([level1.id]);
    expect(
      resolveLevelState({
        classroomId: null,
        level: level1,
        completedLevelIds: done1,
      }),
    ).toBe('completed');

    expect(
      resolveLevelState({
        classroomId: null,
        level: level2,
        completedLevelIds: done1,
        prevLevelId: level1.id,
      }),
    ).toBe('current');
  });

  it('locks un-released levels in Teacher-Controlled School Mode even if previous level is done', () => {
    const done1to5 = new Set<string>(['level-1', 'level-2', 'level-3', 'level-4', 'level-5']);
    const lockedRelease: ClassLevelRelease = {
      levelId: level6.id,
      status: 'locked',
      releaseAt: null,
      completedCount: 0,
      playingCount: 0,
    };

    expect(
      resolveLevelState({
        classroomId: 'class-oak-204',
        level: level6,
        completedLevelIds: done1to5,
        prevLevelId: level5.id,
        classRelease: lockedRelease,
      }),
    ).toBe('teacher_locked');
  });

  it('respects scheduled release timestamps in Teacher-Controlled Mode', () => {
    const done1to5 = new Set<string>(['level-1', 'level-2', 'level-3', 'level-4', 'level-5']);
    const scheduledRelease: ClassLevelRelease = {
      levelId: level6.id,
      status: 'scheduled',
      releaseAt: '2026-10-14T08:00:00Z',
      completedCount: 0,
      playingCount: 0,
    };

    // Before scheduled time -> teacher_locked
    expect(
      resolveLevelState({
        classroomId: 'class-oak-204',
        level: level6,
        completedLevelIds: done1to5,
        prevLevelId: level5.id,
        classRelease: scheduledRelease,
        now: new Date('2026-10-10T08:00:00Z'),
      }),
    ).toBe('teacher_locked');

    // After scheduled time -> current (playable!)
    expect(
      resolveLevelState({
        classroomId: 'class-oak-204',
        level: level6,
        completedLevelIds: done1to5,
        prevLevelId: level5.id,
        classRelease: scheduledRelease,
        now: new Date('2026-10-15T08:00:00Z'),
      }),
    ).toBe('current');
  });

  it('immediately unlocks when teacher toggles status to unlocked', () => {
    const done1to4 = new Set<string>(['level-1', 'level-2', 'level-3', 'level-4']);
    const unlockedRelease: ClassLevelRelease = {
      levelId: level5.id,
      status: 'unlocked',
      releaseAt: null,
      completedCount: 6,
      playingCount: 18,
    };

    expect(
      resolveLevelState({
        classroomId: 'class-oak-204',
        level: level5,
        completedLevelIds: done1to4,
        prevLevelId: 'level-4',
        classRelease: unlockedRelease,
      }),
    ).toBe('current');
  });

  it('finds the next scheduled release accurately', () => {
    const next = getNextScheduledRelease({
      'level-5': { levelId: 'level-5', status: 'unlocked', releaseAt: null, completedCount: 0, playingCount: 0 },
      'level-6': {
        levelId: 'level-6',
        status: 'scheduled',
        releaseAt: '2026-10-14T08:00:00Z',
        completedCount: 0,
        playingCount: 0,
      },
    });
    expect(next?.level.id).toBe('level-6');
  });

  it('provides bilingual Greek + English fields for every level and Aesop fable', () => {
    for (const lvl of ALL_RELEASEABLE_LEVELS) {
      expect(lvl.titleEl.length).toBeGreaterThan(0);
      expect(lvl.title.length).toBeGreaterThan(0);
    }
    expect(ALPHABET_LEVELS).toHaveLength(24);
    expect(CURRICULUM_LEVELS).toHaveLength(8);
    expect(WORDS_LEVELS).toHaveLength(4);
    expect(SPELLING_LEVELS).toHaveLength(4);
    expect(ALL_RELEASEABLE_LEVELS).toHaveLength(56);

    for (const fable of AESOP_FABLES) {
      expect(fable.titleEl.length).toBeGreaterThan(0);
      expect(fable.title.length).toBeGreaterThan(0);
      expect(fable.choices).toHaveLength(2);
      expect(fable.featuredWordIds.length).toBeGreaterThan(0);
    }
  });
});

describe('Teacher Release & Due-Date Scheduling Engine', () => {
  const alpha01 = ALPHABET_LEVELS[0];
  const alpha02 = ALPHABET_LEVELS[1];
  const alpha03 = ALPHABET_LEVELS[2];
  const alpha04 = ALPHABET_LEVELS[3];

  it('stays teacher_locked when no release record exists in School-Linked Mode', () => {
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: new Set<string>(),
        classRelease: undefined,
        now: new Date('2026-09-10T10:00:00Z'),
      }),
    ).toBe('teacher_locked');
    expect(isReleaseCurrentlyActive(undefined, new Date('2026-09-10T10:00:00Z'))).toBe(false);
  });

  it('stays locked before releaseAt and automatically unlocks at/after releaseAt', () => {
    const release: ClassLevelRelease = {
      levelId: alpha01.id,
      status: 'scheduled',
      releaseAt: '2026-09-07T09:00:00Z',
      dueAt: '2026-09-11T17:00:00Z',
      completedCount: 0,
      playingCount: 0,
    };

    // 1 minute before releaseAt -> locked
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: new Set<string>(),
        classRelease: release,
        now: new Date('2026-09-07T08:59:00Z'),
      }),
    ).toBe('teacher_locked');

    // Exact releaseAt -> unlocked
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: new Set<string>(),
        classRelease: release,
        now: new Date('2026-09-07T09:00:00Z'),
      }),
    ).toBe('current');

    // Even if status is 'unlocked', a future releaseAt keeps it locked until releaseAt passes
    const futureUnlocked: ClassLevelRelease = {
      ...release,
      status: 'unlocked',
    };
    expect(isReleaseCurrentlyActive(futureUnlocked, new Date('2026-09-07T08:59:00Z'))).toBe(false);
    expect(isReleaseCurrentlyActive(futureUnlocked, new Date('2026-09-07T09:00:00Z'))).toBe(true);
  });

  it('stays unlocked permanently even after dueAt passes (for both uncompleted and completed replay)', () => {
    const release: ClassLevelRelease = {
      levelId: alpha01.id,
      status: 'scheduled',
      releaseAt: '2026-09-07T09:00:00Z',
      dueAt: '2026-09-11T17:00:00Z',
      completedCount: 1,
      playingCount: 0,
    };

    // Weeks after dueAt -> still playable when uncompleted
    const weeksLater = new Date('2026-11-01T12:00:00Z');
    expect(isReleaseCurrentlyActive(release, weeksLater)).toBe(true);
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: new Set<string>(),
        classRelease: release,
        now: weeksLater,
      }),
    ).toBe('current');

    // Weeks after dueAt -> completed and still replayable (not locked)
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: new Set<string>([alpha01.id]),
        classRelease: release,
        now: weeksLater,
      }),
    ).toBe('completed');
  });

  it('re-locks a level ONLY when the release record is removed', () => {
    const activeRelease: ClassLevelRelease = {
      levelId: alpha01.id,
      status: 'unlocked',
      releaseAt: '2026-09-07T09:00:00Z',
      dueAt: '2026-09-11T17:00:00Z',
      completedCount: 1,
      playingCount: 0,
    };
    const completed = new Set<string>([alpha01.id]);
    const now = new Date('2026-09-15T12:00:00Z');

    // Active release -> completed & replayable
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: completed,
        classRelease: activeRelease,
        now,
      }),
    ).toBe('completed');

    // Release removed (undefined) -> re-locked!
    expect(
      resolveLevelState({
        classroomId: 'class-greek-1',
        level: alpha01,
        completedLevelIds: completed,
        classRelease: undefined,
        now,
      }),
    ).toBe('teacher_locked');
  });

  it('handles the 2-letters-per-week scenario in getDueNextAssignments', () => {
    // Week 1: alpha-01 & alpha-02 released Mon Sep 7, due Fri Sep 11
    // Week 2: alpha-03 & alpha-04 released Mon Sep 14, due Fri Sep 18
    // Week 3 (future): alpha-05 scheduled Mon Sep 21 (not yet active)
    const releases: Record<string, ClassLevelRelease> = {
      'alpha-01': {
        levelId: 'alpha-01',
        status: 'unlocked',
        releaseAt: '2026-09-07T09:00:00Z',
        dueAt: '2026-09-11T17:00:00Z',
        completedCount: 12,
        playingCount: 0,
      },
      'alpha-02': {
        levelId: 'alpha-02',
        status: 'unlocked',
        releaseAt: '2026-09-07T09:05:00Z',
        dueAt: '2026-09-11T17:00:00Z',
        completedCount: 11,
        playingCount: 1,
      },
      'alpha-03': {
        levelId: 'alpha-03',
        status: 'scheduled',
        releaseAt: '2026-09-14T09:00:00Z',
        dueAt: '2026-09-18T17:00:00Z',
        completedCount: 2,
        playingCount: 8,
      },
      'alpha-04': {
        levelId: 'alpha-04',
        status: 'scheduled',
        releaseAt: '2026-09-14T09:00:00Z',
        dueAt: '2026-09-18T17:00:00Z',
        completedCount: 1,
        playingCount: 7,
      },
      'alpha-05': {
        levelId: 'alpha-05',
        status: 'scheduled',
        releaseAt: '2026-09-21T09:00:00Z',
        dueAt: '2026-09-25T17:00:00Z',
        completedCount: 0,
        playingCount: 0,
      },
    };

    const week2Tuesday = new Date('2026-09-15T15:00:00Z');

    // Case A: Child finished Week 1 (alpha-01 & alpha-02), working on Week 2 (alpha-03 & alpha-04)
    const assignmentsA = getDueNextAssignments({
      releases,
      completedLevelIds: new Set<string>([alpha01.id, alpha02.id]),
      now: week2Tuesday,
      category: 'alphabet',
    });

    // alpha-05 is not active yet, so only 4 items returned
    expect(assignmentsA.map((a) => a.level.id)).toEqual([
      'alpha-03',
      'alpha-04',
      'alpha-01',
      'alpha-02',
    ]);
    // Week 2 batch is highlighted as isLatestRelease: true
    expect(assignmentsA[0]).toMatchObject({
      isLatestRelease: true,
      isCompleted: false,
      isOverdue: false,
      dueAt: '2026-09-18T17:00:00Z',
    });
    expect(assignmentsA[1]).toMatchObject({
      isLatestRelease: true,
      isCompleted: false,
      isOverdue: false,
    });
    // Week 1 letters remain unlocked & replayable for revision (not overdue because completed)
    expect(assignmentsA[2]).toMatchObject({
      isLatestRelease: false,
      isCompleted: true,
      isOverdue: false,
    });
    expect(assignmentsA[3]).toMatchObject({
      isLatestRelease: false,
      isCompleted: true,
      isOverdue: false,
    });

    // Case B: Child finished alpha-01 & alpha-03, still owes alpha-04 (latest) and alpha-02 (overdue from Week 1)
    const assignmentsB = getDueNextAssignments({
      releases,
      completedLevelIds: new Set<string>([alpha01.id, alpha03.id]),
      now: week2Tuesday,
      category: 'alphabet',
    });

    // Order: (1) uncompleted latest (alpha-04), (2) other uncompleted (alpha-02, overdue),
    // (3) completed latest (alpha-03), (4) earlier completed (alpha-01)
    expect(assignmentsB.map((a) => a.level.id)).toEqual([
      alpha04.id,
      alpha02.id,
      alpha03.id,
      alpha01.id,
    ]);
    expect(assignmentsB[1].isOverdue).toBe(true);
    expect(assignmentsB[2].isLatestRelease).toBe(true);
    expect(assignmentsB[2].isCompleted).toBe(true);
  });
});
