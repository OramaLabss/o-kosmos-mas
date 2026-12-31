import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildProfile, ClassroomStudentSummary } from '../../../core/types';

interface TableResult {
  data: unknown;
  error: { message: string } | null;
}

const CLASS_UUID = '11111111-1111-4111-8111-111111111111';
const CHILD_A = '22222222-2222-4222-8222-222222222222';
const CHILD_B = '33333333-3333-4333-8333-333333333333';

const mocks = vi.hoisted(() => {
  const tableResults: Record<string, TableResult> = {};
  const from = vi.fn<(table: string) => unknown>((table: string) => {
    const res = () => Promise.resolve(tableResults[table] ?? { data: [], error: null });
    const chain = {
      select: () => chain,
      eq: () => res(),
      in: () => ({
        order: () => ({ limit: () => res() }),
        then: (onFulfilled: (v: TableResult) => unknown, onRejected?: (e: unknown) => unknown) =>
          res().then(onFulfilled, onRejected),
      }),
    };
    return chain;
  });
  const client = { from };
  return {
    tableResults,
    from,
    client,
    supabaseRef: { current: client as typeof client | null },
    isUuid: vi.fn<(val: string | null | undefined) => boolean>(
      (val) => typeof val === 'string' && /^[0-9a-f-]{36}$/i.test(val),
    ),
    formatRelativeTime: vi.fn<(iso: string | null | undefined) => string>(
      (iso) => `rel:${iso ?? ''}`,
    ),
  };
});

vi.mock('../../../lib/supabase', () => ({
  get supabase() {
    return mocks.supabaseRef.current;
  },
}));

vi.mock('../shared', () => ({
  isUuid: (val: string | null | undefined) => mocks.isUuid(val),
  formatRelativeTime: (iso: string | null | undefined) => mocks.formatRelativeTime(iso),
}));

import {
  fetchClassroomAnalytics,
  fetchClassroomHomeworkProgress,
} from '../classroomAnalyticsService';

const makeStudent = (
  id: string,
  displayName: string,
  linkedChildId?: string,
): ClassroomStudentSummary => ({
  id,
  displayName,
  companion: 'owl',
  wearable: 'chiton',
  laurelPoints: 2,
  statusLabel: 'Naxos',
  linkedChildId,
});

const makeLocalChild = (id: string, completedLevelIds: string[]): ChildProfile => ({
  id,
  displayName: 'Local Kid',
  age: 6,
  wearable: 'chiton',
  companion: 'owl',
  starBalance: 12,
  laurelPoints: 3,
  dailyMinutesToday: 10,
  completedLevelIds,
  levelStars: {},
  unlockedGifts: ['Olive Wreath'],
  miniGameStats: { gamesPlayed: 1, totalScore: 90, averageScore: 90 },
});

describe('supabase/classroomAnalyticsService (isolated unit tests)', () => {
  beforeEach(() => {
    mocks.supabaseRef.current = mocks.client;
    mocks.from.mockClear();
    for (const key of Object.keys(mocks.tableResults)) {
      delete mocks.tableResults[key];
    }
  });

  describe('fetchClassroomAnalytics', () => {
    it('returns clean empty cloud bundle when students array is empty or malformed', async () => {
      const empty = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [],
        localChildren: [],
      });
      expect(empty).toEqual({
        source: 'cloud',
        avgAccuracyPct: 0,
        totalLevelsCompleted: 0,
        totalGamesPlayed: 0,
        totalStoriesCompleted: 0,
        students: [],
      });

      const malformed = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: null as unknown as ClassroomStudentSummary[],
        localChildren: null as unknown as ChildProfile[],
      });
      expect(malformed.students).toEqual([]);
    });

    it('aggregates live EU Supabase metrics, deduplicates stories, and guards NaN numbers', async () => {
      mocks.tableResults.child_level_progress = {
        data: [
          { child_id: CHILD_A, level_id: 'l1', completed: true, stars_earned: 3 },
          { child_id: CHILD_A, level_id: 'l2', completed: false, stars_earned: 'NaN' },
          { child_id: CHILD_A, level_id: 'l3', completed: true, stars_earned: null },
        ],
        error: null,
      };
      mocks.tableResults.game_scores = {
        data: [
          {
            child_id: CHILD_A,
            game_type: 'letter_builder',
            score: 95,
            accuracy: 0.9,
            completed_at: '2026-06-01T10:00:00Z',
          },
          {
            child_id: CHILD_A,
            game_type: 'letter_builder',
            score: 'NaN',
            accuracy: -1,
            completed_at: '2026-05-30T10:00:00Z',
          },
          {
            child_id: CHILD_A,
            game_type: null,
            score: null,
            accuracy: 0.7,
            completed_at: null,
          },
        ],
        error: null,
      };
      mocks.tableResults.story_sessions = {
        data: [
          { child_id: CHILD_A, story_id: 'lion', completed: true },
          { child_id: CHILD_A, story_id: 'lion', completed: true },
          { child_id: CHILD_A, story_id: 'fox', completed: false },
        ],
        error: null,
      };
      mocks.tableResults.child_souvenirs = {
        data: [
          { child_id: CHILD_A, label_en: 'Golden Lyre', souvenir_type: 'lyre' },
          { child_id: CHILD_A, label_en: '', souvenir_type: 'amphora' },
        ],
        error: null,
      };

      const res = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent('st-1', 'Ariadne', CHILD_A), makeStudent(CHILD_B, 'Nikos')],
        localChildren: [],
      });

      expect(res.source).toBe('cloud');
      expect(res.avgAccuracyPct).toBe(80);
      expect(res.totalLevelsCompleted).toBe(2);
      expect(res.totalGamesPlayed).toBe(3);
      expect(res.totalStoriesCompleted).toBe(1);

      const ariadne = res.students[0];
      expect(ariadne).toEqual({
        studentId: 'st-1',
        displayName: 'Ariadne',
        levelsCompleted: 2,
        totalStars: 3,
        gamesPlayed: 3,
        avgAccuracyPct: 80,
        bestScore: 95,
        favoriteGame: 'Φτιάξε τη Λέξη • Letter Builder',
        storiesCompleted: 1,
        souvenirLabels: ['Golden Lyre', 'amphora'],
        lastActiveLabel: 'rel:2026-06-01T10:00:00Z',
      });

      const nikos = res.students[1];
      expect(nikos?.favoriteGame).toBe('Ready to explore');
      expect(nikos?.lastActiveLabel).toBe('Joined class');
      expect(nikos?.avgAccuracyPct).toBe(0);
    });

    it('handles null cloud arrays, custom game_type labels, and 0-games cloud average', async () => {
      mocks.tableResults.child_level_progress = { data: null, error: null };
      mocks.tableResults.game_scores = { data: null, error: null };
      mocks.tableResults.story_sessions = { data: null, error: null };
      mocks.tableResults.child_souvenirs = { data: null, error: null };

      const zeroGamesCloud = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent(CHILD_A, 'Ariadne')],
        localChildren: [],
      });
      expect(zeroGamesCloud.source).toBe('cloud');
      expect(zeroGamesCloud.avgAccuracyPct).toBe(0);

      mocks.tableResults.game_scores = {
        data: [{ child_id: CHILD_A, game_type: 'custom_mode', score: 50, accuracy: 'NaN' }],
        error: null,
      };
      const customGameCloud = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent(CHILD_A, 'Ariadne')],
        localChildren: [],
      });
      expect(customGameCloud.students[0]?.favoriteGame).toBe('custom_mode');
      expect(customGameCloud.students[0]?.avgAccuracyPct).toBe(0);
    });

    it('falls back to local children summary on non-UUIDs, null supabase, partial query errors, or network throw', async () => {
      const students = [
        makeStudent('local-st-1', 'Fallback Name', 'local-kid-1'),
        makeStudent('local-st-2', 'Unlinked Kid'),
      ];
      const localChildren = [makeLocalChild('local-kid-1', ['lvl-1', 'lvl-2'])];

      const nonUuidClass = await fetchClassroomAnalytics({
        classroomId: 'demo-class',
        students,
        localChildren,
      });
      expect(nonUuidClass.source).toBe('local');
      expect(nonUuidClass.totalLevelsCompleted).toBe(2);
      expect(nonUuidClass.students[0]?.displayName).toBe('Local Kid');
      expect(nonUuidClass.students[0]?.totalStars).toBe(12);
      expect(nonUuidClass.students[1]?.levelsCompleted).toBe(0);

      const nonUuidStudents = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent('local-only', 'Demo Kid')],
        localChildren: [],
      });
      expect(nonUuidStudents.source).toBe('local');
      expect(nonUuidStudents.avgAccuracyPct).toBe(0);

      mocks.tableResults.scores_err = { data: null, error: { message: 'Failed' } };
      mocks.tableResults.game_scores = { data: null, error: { message: 'Query error' } };
      const partialErr = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent(CHILD_A, 'Ariadne')],
        localChildren: [],
      });
      expect(partialErr.source).toBe('local');

      mocks.from.mockImplementationOnce(() => {
        throw new Error('Network unreachable');
      });
      const thrownFallback = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent(CHILD_A, 'Ariadne')],
        localChildren: [],
      });
      expect(thrownFallback.source).toBe('local');

      mocks.supabaseRef.current = null;
      const noSupabase = await fetchClassroomAnalytics({
        classroomId: CLASS_UUID,
        students: [makeStudent(CHILD_A, 'Ariadne')],
        localChildren: [],
      });
      expect(noSupabase.source).toBe('local');
    });
  });

  describe('fetchClassroomHomeworkProgress', () => {
    it('degrades to [] when unconfigured, invalid UUID, empty/invalid profiles, query error, or thrown error', async () => {
      expect(await fetchClassroomHomeworkProgress('not-a-uuid')).toEqual([]);

      mocks.supabaseRef.current = null;
      expect(await fetchClassroomHomeworkProgress(CLASS_UUID)).toEqual([]);

      mocks.supabaseRef.current = mocks.client;
      mocks.tableResults.child_profiles = { data: null, error: { message: 'Denied' } };
      expect(await fetchClassroomHomeworkProgress(CLASS_UUID)).toEqual([]);

      mocks.tableResults.child_profiles = { data: [{ id: null }, { id: 'not-uuid' }], error: null };
      expect(await fetchClassroomHomeworkProgress(CLASS_UUID)).toEqual([]);

      mocks.tableResults.child_profiles = { data: [{ id: CHILD_A }], error: null };
      mocks.tableResults.child_level_progress = { data: null, error: { message: 'Error' } };
      expect(await fetchClassroomHomeworkProgress(CLASS_UUID)).toEqual([]);

      mocks.from.mockImplementationOnce(() => {
        throw new Error('Offline');
      });
      expect(await fetchClassroomHomeworkProgress(CLASS_UUID)).toEqual([]);
    });

    it('normalizes valid and edge-case progress rows cleanly', async () => {
      mocks.tableResults.child_profiles = { data: [{ id: CHILD_A }], error: null };
      mocks.tableResults.child_level_progress = {
        data: [
          {
            child_id: CHILD_A,
            level_id: 'lvl-1',
            completed: true,
            stars_earned: 3,
            best_score: '92',
            updated_at: '2026-06-02T12:00:00Z',
          },
          {
            child_id: CHILD_A,
            level_id: 'lvl-2',
            completed: false,
            stars_earned: 'NaN',
            best_score: null,
            updated_at: '2026-06-02T12:00:00Z',
          },
          {
            child_id: CHILD_A,
            level_id: 'lvl-3',
            completed: true,
            stars_earned: null,
            best_score: 'not-a-number',
            updated_at: null,
          },
        ],
        error: null,
      };

      const rows = await fetchClassroomHomeworkProgress(CLASS_UUID);
      expect(rows).toEqual([
        {
          childId: CHILD_A,
          levelId: 'lvl-1',
          completed: true,
          starsEarned: 3,
          bestScore: 92,
          completedAt: '2026-06-02T12:00:00Z',
        },
        {
          childId: CHILD_A,
          levelId: 'lvl-2',
          completed: false,
          starsEarned: 0,
          bestScore: null,
          completedAt: null,
        },
        {
          childId: CHILD_A,
          levelId: 'lvl-3',
          completed: true,
          starsEarned: 0,
          bestScore: null,
          completedAt: null,
        },
      ]);
    });
  });
});
