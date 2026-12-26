import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';
import type { ClassLevelRelease, ClassroomStudentSummary, CurriculumLevel } from '../types';

const { mockLevels, mockIsReleaseCurrentlyActive } = vi.hoisted(() => ({
  mockLevels: [
    { id: 'alpha-01', levelIndex: 1, category: 'alphabet', titleEl: 'Α', title: 'Alpha', description: '' },
    { id: 'alpha-02', levelIndex: 2, category: 'alphabet', titleEl: 'Β', title: 'Beta', description: '' },
    { id: 'alpha-03', levelIndex: 3, category: 'alphabet', titleEl: 'Γ', title: 'Gamma', description: '' },
    { id: 'ms-articles-1', levelIndex: 1, category: 'middle_school', titleEl: 'Άρθρα', title: 'Articles', description: '' },
    { id: 'level-1', levelIndex: 1, titleEl: 'Οδύσσεια', title: 'Odyssey 1', description: '' },
    { id: 'gcse-theme-1', levelIndex: 1, category: 'gcse', titleEl: 'Θέμα 1', title: 'Theme 1', description: '' },
    { id: 'gcse-verbs-present', levelIndex: 2, category: 'gcse', titleEl: 'Ρήματα', title: 'Verbs', description: '' },
    { id: 'gcse-exam-foundation', levelIndex: 3, category: 'gcse', titleEl: 'Εξέταση', title: 'Foundation', description: '' },
    { id: 'gcse-exam-higher', levelIndex: 4, category: 'gcse', titleEl: 'Εξέταση', title: 'Higher', description: '' },
  ] as CurriculumLevel[],
  mockIsReleaseCurrentlyActive: vi.fn<(release: ClassLevelRelease | undefined, now?: Date) => boolean>(),
}));

vi.mock('../levelRelease', () => ({
  ALL_RELEASEABLE_LEVELS: mockLevels,
  isReleaseCurrentlyActive: (release: ClassLevelRelease | undefined, now?: Date) =>
    mockIsReleaseCurrentlyActive(release, now),
}));

vi.mock('../gcseCurriculum', () => ({
  GCSE_DIFFICULTY_ORDER: ['basic', 'intermediate', 'advanced', 'extra'],
  GCSE_DIFFICULTY_META: {
    basic: { labelEn: 'Basic', shortBand: 'G1–3' },
    intermediate: { labelEn: 'Intermediate', shortBand: 'G4–5' },
    advanced: { labelEn: 'Advanced', shortBand: 'G6–7' },
    extra: { labelEn: 'Extra', shortBand: 'G8–9' },
  },
}));

import { buildHomeworkMatrix, type ChildLevelProgressRecord } from '../homeworkMatrix';

const NOW = new Date('2026-10-15T12:00:00.000Z');

const STUDENTS: ClassroomStudentSummary[] = [
  {
    id: 'stu-1',
    linkedChildId: 'child-1',
    displayName: 'Elena',
    companion: 'athena_owl',
    wearable: 'laurel_wreath',
    laurelPoints: 12,
    statusLabel: 'Aegean Harbor',
  },
  {
    id: 'stu-2',
    displayName: 'Nikos',
    companion: 'aegean_dolphin',
    wearable: 'aegean_cap',
    laurelPoints: 8,
    statusLabel: 'Olive Grove',
  },
];

function makeRelease(
  levelId: string,
  overrides: Partial<ClassLevelRelease> = {},
): ClassLevelRelease {
  return {
    levelId,
    status: 'unlocked',
    releaseAt: '2026-10-01T00:00:00.000Z',
    dueAt: null,
    completedCount: 0,
    playingCount: 0,
    ...overrides,
  };
}

describe('homeworkMatrix', () => {
  beforeEach(() => {
    mockIsReleaseCurrentlyActive.mockReset();
    mockIsReleaseCurrentlyActive.mockImplementation((rel, now = NOW) => {
      if (!rel || rel.status === 'locked') return false;
      if (!rel.releaseAt) return true;
      const ms = new Date(rel.releaseAt).getTime();
      return !Number.isNaN(ms) && ms <= now.getTime();
    });
  });

  it('classifies done_on_time, done_late, overdue, due_soon, open, and scheduled accurately', () => {
    const releases: Record<string, ClassLevelRelease> = {
      'alpha-01': makeRelease('alpha-01', {
        releaseAt: '2026-10-01T00:00:00.000Z',
        dueAt: '2026-10-10T23:59:59.000Z',
      }),
      'alpha-02': makeRelease('alpha-02', {
        releaseAt: '2026-10-03T00:00:00.000Z',
        dueAt: '2026-10-12T23:59:59.000Z',
      }),
      'ms-articles-1': makeRelease('ms-articles-1', {
        releaseAt: '2026-10-10T00:00:00.000Z',
        dueAt: '2026-10-17T23:59:59.000Z',
      }),
      'level-1': makeRelease('level-1', {
        releaseAt: '2026-10-12T00:00:00.000Z',
        dueAt: '2026-10-25T23:59:59.000Z',
      }),
      'gcse-theme-1': makeRelease('gcse-theme-1', {
        status: 'scheduled',
        releaseAt: '2026-10-20T00:00:00.000Z',
        dueAt: '2026-10-28T23:59:59.000Z',
      }),
      'alpha-03': makeRelease('alpha-03', { status: 'locked', releaseAt: null }),
    };

    const progressRecords: ChildLevelProgressRecord[] = [
      {
        childId: 'child-1',
        levelId: 'alpha-01',
        completed: true,
        starsEarned: 3,
        bestScore: 100,
        completedAt: '2026-10-09T18:00:00.000Z',
      },
      {
        childId: 'stu-1', // fallback match on student.id when linkedChildId has no record
        levelId: 'alpha-02',
        completed: true,
        starsEarned: 2,
        bestScore: 80,
        completedAt: '2026-10-14T10:00:00.000Z',
      },
    ];

    const matrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases,
      progressRecords,
      now: NOW,
    });

    expect(matrix.columns.map((c) => c.level.id)).toEqual([
      'gcse-theme-1',
      'level-1',
      'ms-articles-1',
      'alpha-02',
      'alpha-01',
    ]);

    const elena = matrix.rows.find((r) => r.student.id === 'stu-1')!;
    const nikos = matrix.rows.find((r) => r.student.id === 'stu-2')!;

    expect(elena.cells['alpha-01'].status).toBe('done_on_time');
    expect(elena.cells['alpha-02'].status).toBe('done_late');
    expect(elena.cells['ms-articles-1'].status).toBe('due_soon');
    expect(elena.cells['level-1'].status).toBe('open');
    expect(elena.cells['gcse-theme-1'].status).toBe('scheduled');
    expect(elena.completionPercent).toBe(50);

    expect(nikos.cells['alpha-01'].status).toBe('overdue');
    expect(nikos.cells['alpha-02'].status).toBe('overdue');
    expect(matrix.overallCompletionPercent).toBe(25);
    expect(matrix.totalOnTime).toBe(1);
    expect(matrix.totalLate).toBe(1);
    expect(matrix.totalOverdue).toBe(2);
    expect(matrix.totalDueSoon).toBe(2);
    expect(matrix.totalActiveAssignments).toBe(4);
  });

  it('sorts columns cleanly when releaseAt is null, invalid, or equal', () => {
    const releases: Record<string, ClassLevelRelease> = {
      'alpha-01': makeRelease('alpha-01', { releaseAt: null }),
      'alpha-02': makeRelease('alpha-02', { releaseAt: 'invalid-date' }),
      'alpha-03': makeRelease('alpha-03', { releaseAt: '2026-10-05T00:00:00.000Z' }),
      'ms-articles-1': makeRelease('ms-articles-1', { releaseAt: '2026-10-05T00:00:00.000Z' }),
    };

    const matrix = buildHomeworkMatrix({
      students: [],
      releases,
      progressRecords: [],
      now: NOW,
    });

    expect(matrix.columns.map((c) => c.level.id)).toEqual([
      'ms-articles-1',
      'alpha-03',
      'alpha-01',
      'alpha-02',
    ]);
    expect(matrix.overallCompletionPercent).toBe(0);
    expect(matrix.columns[0].completionPercent).toBe(0);
  });

  it('handles empty releases and only scheduled releases without dividing by zero', () => {
    const matrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases: {
        'gcse-theme-1': makeRelease('gcse-theme-1', {
          status: 'scheduled',
          releaseAt: '2026-11-01T00:00:00.000Z',
        }),
      },
      progressRecords: [],
      now: NOW,
    });

    expect(matrix.totalActiveAssignments).toBe(0);
    expect(matrix.overallCompletionPercent).toBe(0);
    expect(matrix.rows.every((r) => r.activeCount === 0 && r.completionPercent === 0)).toBe(true);
    expect(matrix.hasGcseActivity).toBe(false);
  });

  it('filters columns by every category', () => {
    const releases: Record<string, ClassLevelRelease> = {
      'alpha-01': makeRelease('alpha-01'),
      'ms-articles-1': makeRelease('ms-articles-1'),
      'level-1': makeRelease('level-1'),
      'gcse-theme-1': makeRelease('gcse-theme-1'),
    };

    expect(
      buildHomeworkMatrix({ students: STUDENTS, releases, progressRecords: [], category: 'alphabet', now: NOW }).columns.map(
        (c) => c.level.id,
      ),
    ).toEqual(['alpha-01']);
    expect(
      buildHomeworkMatrix({ students: STUDENTS, releases, progressRecords: [], category: 'middle_school', now: NOW }).columns.map(
        (c) => c.level.id,
      ),
    ).toEqual(['ms-articles-1']);
    expect(
      buildHomeworkMatrix({ students: STUDENTS, releases, progressRecords: [], category: 'odyssey', now: NOW }).columns.map(
        (c) => c.level.id,
      ),
    ).toEqual(['level-1']);
    expect(
      buildHomeworkMatrix({ students: STUDENTS, releases, progressRecords: [], category: 'gcse', now: NOW }).columns.map(
        (c) => c.level.id,
      ),
    ).toEqual(['gcse-theme-1']);
  });

  it('aggregates GCSE grade bands across star fallbacks, exam overrides, and learning events', () => {
    const progressRecords: ChildLevelProgressRecord[] = [
      // Ignored: non-gcse or empty gcse record
      { childId: 'child-1', levelId: 'alpha-01', completed: true, starsEarned: 3, bestScore: 100, completedAt: null },
      { childId: 'child-1', levelId: 'gcse-theme-1', completed: false, starsEarned: 0, bestScore: null, completedAt: null },
      // Star-based score resolution (bestScore null):
      { childId: 'child-1', levelId: 'gcse-theme-1', completed: true, starsEarned: 3, bestScore: null, completedAt: null }, // 95 -> extra
      { childId: 'child-1', levelId: 'gcse-theme-2', completed: false, starsEarned: 2, bestScore: null, completedAt: null }, // 78 -> advanced
      { childId: 'child-1', levelId: 'gcse-exam-foundation', completed: true, starsEarned: 1, bestScore: null, completedAt: null }, // 60 -> intermediate
      { childId: 'child-1', levelId: 'gcse-theme-3', completed: false, starsEarned: 0, bestScore: Number.NaN, completedAt: null }, // 40 -> basic
      // Explicit exam overrides:
      { childId: 'stu-2', levelId: 'gcse-exam-foundation', completed: true, starsEarned: 1, bestScore: 48, completedAt: null }, // basic
      { childId: 'stu-2', levelId: 'gcse-exam-higher', completed: true, starsEarned: 3, bestScore: 92, completedAt: null }, // extra
      { childId: 'child-1', levelId: 'gcse-exam-higher', completed: true, starsEarned: 2, bestScore: 82, completedAt: null }, // advanced
      { childId: 'stu-2', levelId: 'gcse-verbs-present', completed: true, starsEarned: 2, bestScore: 65, completedAt: null }, // intermediate
    ];

    const learningEvents: ChildLearningEventRecord[] = [
      // Missing metadata & invalid difficulty ignored
      { id: 'e0', childId: 'child-1', classroomId: 'c1', eventType: 'mini_game_round', targetId: 'gcse-theme-1', createdAt: '2026-10-14T09:00:00Z' },
      { id: 'e1', childId: 'child-1', classroomId: 'c1', eventType: 'mini_game_round', targetId: 'gcse-theme-1', metadata: { difficulty: 'invalid' }, createdAt: '2026-10-14T09:00:00Z' },
      // Duplicate completed module key already counted from progressRecords
      { id: 'e2', childId: 'child-1', classroomId: 'c1', eventType: 'mini_game_round', targetId: 'gcse-theme-1', metadata: { difficulty: 'extra', score: 100, completed: true }, createdAt: '2026-10-14T09:00:00Z' },
      // New completed module via scorePercent
      { id: 'e3', childId: 'stu-2', classroomId: 'c1', eventType: 'mini_game_round', targetId: 'gcse-verbs-past', metadata: { difficulty: 'intermediate', scorePercent: 75, completed: true }, createdAt: '2026-10-14T10:00:00Z' },
    ];

    const matrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases: {},
      progressRecords,
      learningEvents,
      category: 'gcse',
      now: NOW,
    });

    expect(matrix.hasGcseActivity).toBe(true);
    const byBand = new Map(matrix.gcseGradeBands.map((b) => [b.band, b]));
    expect(byBand.get('basic')).toMatchObject({ attempts: 2, completedModules: 1, averageScore: 48 });
    expect(byBand.get('intermediate')).toMatchObject({ attempts: 3, completedModules: 3, averageScore: 70 });
    expect(byBand.get('advanced')).toMatchObject({ attempts: 2, completedModules: 1, averageScore: 82 });
    expect(byBand.get('extra')).toMatchObject({ attempts: 3, completedModules: 2, averageScore: 96 });
  });
});
