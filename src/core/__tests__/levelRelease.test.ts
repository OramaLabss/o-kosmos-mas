import { describe, expect, it } from 'vitest';
import {
  AESOP_FABLES,
  CURRICULUM_LEVELS,
  getNextScheduledRelease,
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
    for (const lvl of CURRICULUM_LEVELS) {
      expect(lvl.titleEl.length).toBeGreaterThan(0);
      expect(lvl.title.length).toBeGreaterThan(0);
    }
    for (const fable of AESOP_FABLES) {
      expect(fable.titleEl.length).toBeGreaterThan(0);
      expect(fable.title.length).toBeGreaterThan(0);
      expect(fable.choices).toHaveLength(2);
      expect(fable.featuredWordIds.length).toBeGreaterThan(0);
    }
  });
});
