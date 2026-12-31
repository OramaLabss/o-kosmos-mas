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

function makeRelease(
  levelId: string,
  overrides: Partial<ClassLevelRelease> = {},
): ClassLevelRelease {
  return {
    levelId,
    status: 'unlocked',
    releaseAt: null,
    completedCount: 0,
    playingCount: 0,
    ...overrides,
  };
}

describe('levelRelease', () => {
  const level1 = CURRICULUM_LEVELS[0];
  const level2 = CURRICULUM_LEVELS[1];
  const level5 = CURRICULUM_LEVELS[4];
  const level6 = CURRICULUM_LEVELS[5];
  const alpha01 = ALPHABET_LEVELS[0];
  const alpha02 = ALPHABET_LEVELS[1];
  const alpha03 = ALPHABET_LEVELS[2];
  const alpha04 = ALPHABET_LEVELS[3];

  it('exports bilingual curriculum collections and Aesop fables', () => {
    expect(ALPHABET_LEVELS).toHaveLength(24);
    expect(CURRICULUM_LEVELS).toHaveLength(8);
    expect(WORDS_LEVELS).toHaveLength(4);
    expect(SPELLING_LEVELS).toHaveLength(4);
    expect(ALL_RELEASEABLE_LEVELS).toHaveLength(56);
    expect(ALL_RELEASEABLE_LEVELS.every((l) => l.titleEl.length > 0 && l.title.length > 0)).toBe(
      true,
    );
    expect(AESOP_FABLES.every((f) => f.choices.length === 2 && f.featuredWordIds.length > 0)).toBe(
      true,
    );
  });

  describe('isReleaseCurrentlyActive', () => {
    const now = new Date('2026-09-10T10:00:00Z');

    it('returns false for undefined, locked, future releaseAt, and invalid releaseAt', () => {
      expect(isReleaseCurrentlyActive(undefined, now)).toBe(false);
      expect(isReleaseCurrentlyActive(makeRelease('alpha-01', { status: 'locked' }), now)).toBe(
        false,
      );
      expect(
        isReleaseCurrentlyActive(
          makeRelease('alpha-01', { status: 'scheduled', releaseAt: '2026-09-10T10:00:01Z' }),
          now,
        ),
      ).toBe(false);
      expect(
        isReleaseCurrentlyActive(
          makeRelease('alpha-01', { status: 'unlocked', releaseAt: '2026-09-11T00:00:00Z' }),
          now,
        ),
      ).toBe(false);
      expect(
        isReleaseCurrentlyActive(
          makeRelease('alpha-01', { status: 'scheduled', releaseAt: 'not-a-date' }),
          now,
        ),
      ).toBe(false);
    });

    it('returns true for unlocked without releaseAt or releaseAt at/before now', () => {
      expect(isReleaseCurrentlyActive(makeRelease('alpha-01'), now)).toBe(true);
      expect(
        isReleaseCurrentlyActive(
          makeRelease('alpha-01', { status: 'scheduled', releaseAt: '2026-09-10T10:00:00Z' }),
          now,
        ),
      ).toBe(true);
      expect(
        isReleaseCurrentlyActive(
          makeRelease('alpha-01', { status: 'scheduled', releaseAt: '2026-09-01T00:00:00Z' }),
          now,
        ),
      ).toBe(true);
    });
  });

  describe('resolveLevelState', () => {
    it('handles family self-paced progression (current, completed, sequence_locked)', () => {
      expect(
        resolveLevelState({ classroomId: null, level: level1, completedLevelIds: new Set() }),
      ).toBe('current');
      expect(
        resolveLevelState({
          classroomId: null,
          level: level2,
          completedLevelIds: new Set(),
          prevLevelId: level1.id,
        }),
      ).toBe('sequence_locked');
      expect(
        resolveLevelState({
          classroomId: null,
          level: level1,
          completedLevelIds: new Set([level1.id]),
        }),
      ).toBe('completed');
      expect(
        resolveLevelState({
          classroomId: null,
          level: level2,
          completedLevelIds: new Set([level1.id]),
          prevLevelId: level1.id,
        }),
      ).toBe('current');
    });

    it('handles school mode (missing, locked, scheduled, unlocked, completed, prevDone false)', () => {
      const done1to5 = new Set(['level-1', 'level-2', 'level-3', 'level-4', 'level-5']);
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: alpha01,
          completedLevelIds: new Set(),
          classRelease: undefined,
        }),
      ).toBe('teacher_locked');
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: level6,
          completedLevelIds: done1to5,
          prevLevelId: level5.id,
          classRelease: makeRelease(level6.id, { status: 'locked' }),
        }),
      ).toBe('teacher_locked');
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: level6,
          completedLevelIds: done1to5,
          prevLevelId: level5.id,
          classRelease: makeRelease(level6.id, {
            status: 'scheduled',
            releaseAt: '2026-10-14T08:00:00Z',
          }),
          now: new Date('2026-10-10T08:00:00Z'),
        }),
      ).toBe('teacher_locked');
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: level6,
          completedLevelIds: done1to5,
          prevLevelId: level5.id,
          classRelease: makeRelease(level6.id, {
            status: 'scheduled',
            releaseAt: '2026-10-14T08:00:00Z',
          }),
          now: new Date('2026-10-15T08:00:00Z'),
        }),
      ).toBe('current');
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: level6,
          completedLevelIds: new Set(),
          prevLevelId: level5.id,
          classRelease: makeRelease(level6.id, { status: 'unlocked' }),
        }),
      ).toBe('unlocked');
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: level6,
          completedLevelIds: new Set(),
          classRelease: makeRelease(level6.id, { status: 'unlocked' }),
        }),
      ).toBe('current');
      expect(
        resolveLevelState({
          classroomId: 'cls-1',
          level: alpha01,
          completedLevelIds: new Set([alpha01.id]),
          classRelease: makeRelease(alpha01.id, {
            status: 'scheduled',
            releaseAt: '2026-09-07T09:00:00Z',
            dueAt: '2026-09-11T17:00:00Z',
          }),
          now: new Date('2026-11-01T12:00:00Z'),
        }),
      ).toBe('completed');
    });
  });

  describe('getDueNextAssignments', () => {
    it('returns empty array when no releases are active', () => {
      expect(
        getDueNextAssignments({
          releases: {},
          completedLevelIds: new Set(),
        }),
      ).toEqual([]);
    });

    it('orders tiers 0..3 and flags overdue, latest release, and completed assignments', () => {
      const releases: Record<string, ClassLevelRelease> = {
        'alpha-01': makeRelease('alpha-01', {
          releaseAt: '2026-09-07T09:00:00Z',
          dueAt: '2026-09-11T17:00:00Z',
        }),
        'alpha-02': makeRelease('alpha-02', {
          releaseAt: '2026-09-07T09:05:00Z',
          dueAt: '2026-09-11T17:00:00Z',
        }),
        'alpha-03': makeRelease('alpha-03', {
          status: 'scheduled',
          releaseAt: '2026-09-14T09:00:00Z',
          dueAt: '2026-09-18T17:00:00Z',
        }),
        'alpha-04': makeRelease('alpha-04', {
          status: 'scheduled',
          releaseAt: '2026-09-14T09:00:00Z',
          dueAt: '2026-09-18T17:00:00Z',
        }),
        'alpha-05': makeRelease('alpha-05', {
          status: 'scheduled',
          releaseAt: '2026-09-21T09:00:00Z',
          dueAt: '2026-09-25T17:00:00Z',
        }),
      };

      const assignments = getDueNextAssignments({
        releases,
        completedLevelIds: new Set([alpha01.id, alpha03.id]),
        now: new Date('2026-09-15T15:00:00Z'),
        category: 'alphabet',
      });

      expect(assignments.map((a) => a.level.id)).toEqual([
        alpha04.id,
        alpha02.id,
        alpha03.id,
        alpha01.id,
      ]);
      expect(assignments[1].isOverdue).toBe(true);
      expect(assignments[2].isLatestRelease).toBe(true);
      expect(assignments[2].isCompleted).toBe(true);
    });

    it('sorts by dueAt presence/value, releaseAt for tier 1, and release day for tier 3', () => {
      const releases: Record<string, ClassLevelRelease> = {
        'alpha-01': makeRelease('alpha-01', {
          releaseAt: '2026-09-01T09:00:00Z',
          dueAt: '2026-09-20T09:00:00Z',
        }),
        'alpha-02': makeRelease('alpha-02', {
          releaseAt: '2026-09-05T09:00:00Z',
          dueAt: '2026-09-18T09:00:00Z',
        }),
        'alpha-03': makeRelease('alpha-03', {
          releaseAt: '2026-09-02T09:00:00Z',
          dueAt: null,
        }),
        'alpha-04': makeRelease('alpha-04', {
          releaseAt: '2026-09-06T09:00:00Z',
          dueAt: 'invalid-due',
        }),
        'alpha-05': makeRelease('alpha-05', {
          releaseAt: '2026-09-10T09:00:00Z',
          dueAt: null,
        }),
      };

      const uncompleted = getDueNextAssignments({
        releases,
        completedLevelIds: new Set(),
        now: new Date('2026-09-12T00:00:00Z'),
        category: 'alphabet',
      });
      // Latest (alpha-05) first, then due dates (alpha-02 before alpha-01), then no-due sorted newest releaseAt first (alpha-04 before alpha-03)
      expect(uncompleted.map((a) => a.level.id)).toEqual([
        'alpha-05',
        'alpha-02',
        'alpha-01',
        'alpha-04',
        'alpha-03',
      ]);

      const allCompleted = getDueNextAssignments({
        releases,
        completedLevelIds: new Set(['alpha-01', 'alpha-02', 'alpha-03', 'alpha-04', 'alpha-05']),
        now: new Date('2026-09-12T00:00:00Z'),
        category: 'alphabet',
      });
      // Completed latest (alpha-05), then tier 3 sorted by newest release day descending
      expect(allCompleted.map((a) => a.level.id)).toEqual([
        'alpha-05',
        'alpha-04',
        'alpha-02',
        'alpha-03',
        'alpha-01',
      ]);

      // Tie-break on equal releaseAt (tier 1) and equal release day (tier 3) falls back to levelIndex
      const tiedReleases: Record<string, ClassLevelRelease> = {
        'alpha-01': makeRelease('alpha-01', { releaseAt: '2026-09-01T09:00:00Z', dueAt: null }),
        'alpha-02': makeRelease('alpha-02', { releaseAt: '2026-09-01T09:00:00Z', dueAt: null }),
        'alpha-03': makeRelease('alpha-03', { releaseAt: '2026-09-10T09:00:00Z', dueAt: null }),
      };
      expect(
        getDueNextAssignments({
          releases: tiedReleases,
          completedLevelIds: new Set(),
          now: new Date('2026-09-12T00:00:00Z'),
        }).map((a) => a.level.id),
      ).toEqual(['alpha-03', 'alpha-01', 'alpha-02']);
      expect(
        getDueNextAssignments({
          releases: tiedReleases,
          completedLevelIds: new Set(['alpha-01', 'alpha-02', 'alpha-03']),
          now: new Date('2026-09-12T00:00:00Z'),
        }).map((a) => a.level.id),
      ).toEqual(['alpha-03', 'alpha-01', 'alpha-02']);

      // Unlocked without releaseAt still appears with isLatestRelease: false
      const noReleaseDate = getDueNextAssignments({
        releases: { 'alpha-01': makeRelease('alpha-01', { releaseAt: null, dueAt: null }) },
        completedLevelIds: new Set(),
        now: new Date('2026-09-12T00:00:00Z'),
      });
      expect(noReleaseDate[0]).toMatchObject({ isLatestRelease: false, isOverdue: false });
    });
  });

  describe('getNextScheduledRelease', () => {
    it('returns the first scheduled release or null when none exist', () => {
      expect(getNextScheduledRelease({})).toBeNull();
      expect(
        getNextScheduledRelease({
          'level-5': makeRelease('level-5', { status: 'unlocked' }),
        }),
      ).toBeNull();
      const next = getNextScheduledRelease({
        'level-5': makeRelease('level-5', { status: 'unlocked' }),
        'level-6': makeRelease('level-6', {
          status: 'scheduled',
          releaseAt: '2026-10-14T08:00:00Z',
        }),
      });
      expect(next?.level.id).toBe('level-6');
    });
  });
});
