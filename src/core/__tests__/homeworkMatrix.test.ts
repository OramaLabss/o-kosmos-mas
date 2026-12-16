import { describe, expect, it } from 'vitest';
import {
  buildHomeworkMatrix,
  type ChildLevelProgressRecord,
} from '../homeworkMatrix';
import type { ClassLevelRelease, ClassroomStudentSummary } from '../types';
import type { ChildLearningEventRecord } from '../../services/analyticsTracker';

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

describe('buildHomeworkMatrix', () => {
  it('classifies done_on_time, done_late, overdue, due_soon, open, and scheduled accurately', () => {
    const releases: Record<string, ClassLevelRelease> = {
      // Past due (overdue for Nikos, done_on_time for Elena)
      'alpha-01': makeRelease('alpha-01', {
        releaseAt: '2026-10-01T00:00:00.000Z',
        dueAt: '2026-10-10T23:59:59.000Z',
      }),
      // Past due (done_late for Elena, overdue for Nikos)
      'alpha-02': makeRelease('alpha-02', {
        releaseAt: '2026-10-03T00:00:00.000Z',
        dueAt: '2026-10-12T23:59:59.000Z',
      }),
      // Due within 3 days (due_soon for both)
      'ms-articles-1': makeRelease('ms-articles-1', {
        releaseAt: '2026-10-10T00:00:00.000Z',
        dueAt: '2026-10-17T23:59:59.000Z',
      }),
      // Due more than 3 days away (open for both)
      'level-1': makeRelease('level-1', {
        releaseAt: '2026-10-12T00:00:00.000Z',
        dueAt: '2026-10-25T23:59:59.000Z',
      }),
      // Scheduled for future release
      'gcse-theme-1': makeRelease('gcse-theme-1', {
        status: 'scheduled',
        releaseAt: '2026-10-20T00:00:00.000Z',
        dueAt: '2026-10-28T23:59:59.000Z',
      }),
      // Locked — must be excluded from columns
      'alpha-03': makeRelease('alpha-03', {
        status: 'locked',
        releaseAt: null,
      }),
    };

    const progressRecords: ChildLevelProgressRecord[] = [
      {
        childId: 'child-1', // matched via linkedChildId
        levelId: 'alpha-01',
        completed: true,
        starsEarned: 3,
        bestScore: 100,
        completedAt: '2026-10-09T18:00:00.000Z', // before dueAt
      },
      {
        childId: 'child-1',
        levelId: 'alpha-02',
        completed: true,
        starsEarned: 2,
        bestScore: 80,
        completedAt: '2026-10-14T10:00:00.000Z', // after dueAt
      },
    ];

    const matrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases,
      progressRecords,
      now: NOW,
    });

    // Locked alpha-03 excluded; remaining 5 ordered by most recent releaseAt first
    expect(matrix.columns.map((c) => c.level.id)).toEqual([
      'gcse-theme-1',
      'level-1',
      'ms-articles-1',
      'alpha-02',
      'alpha-01',
    ]);

    const elenaRow = matrix.rows.find((r) => r.student.id === 'stu-1')!;
    const nikosRow = matrix.rows.find((r) => r.student.id === 'stu-2')!;

    expect(elenaRow.cells['alpha-01'].status).toBe('done_on_time');
    expect(elenaRow.cells['alpha-02'].status).toBe('done_late');
    expect(elenaRow.cells['ms-articles-1'].status).toBe('due_soon');
    expect(elenaRow.cells['level-1'].status).toBe('open');
    expect(elenaRow.cells['gcse-theme-1'].status).toBe('scheduled');

    expect(nikosRow.cells['alpha-01'].status).toBe('overdue');
    expect(nikosRow.cells['alpha-02'].status).toBe('overdue');
    expect(nikosRow.cells['ms-articles-1'].status).toBe('due_soon');
    expect(nikosRow.cells['level-1'].status).toBe('open');
    expect(nikosRow.cells['gcse-theme-1'].status).toBe('scheduled');

    // Per-student metrics (4 active assignments; scheduled excluded from activeCount)
    expect(elenaRow.activeCount).toBe(4);
    expect(elenaRow.completedCount).toBe(2);
    expect(elenaRow.overdueCount).toBe(0);
    expect(elenaRow.completionPercent).toBe(50);

    expect(nikosRow.activeCount).toBe(4);
    expect(nikosRow.completedCount).toBe(0);
    expect(nikosRow.overdueCount).toBe(2);
    expect(nikosRow.completionPercent).toBe(0);

    // Per-column metrics
    const alpha01Col = matrix.columns.find((c) => c.level.id === 'alpha-01')!;
    expect(alpha01Col.completedCount).toBe(1);
    expect(alpha01Col.completionPercent).toBe(50);
    expect(alpha01Col.isActive).toBe(true);

    const gcseCol = matrix.columns.find((c) => c.level.id === 'gcse-theme-1')!;
    expect(gcseCol.isActive).toBe(false);
    expect(gcseCol.completedCount).toBe(0);

    // Overall summary KPIs (2 completed out of 8 active student-assignment cells = 25%)
    expect(matrix.overallCompletionPercent).toBe(25);
    expect(matrix.totalOnTime).toBe(1);
    expect(matrix.totalLate).toBe(1);
    expect(matrix.totalOverdue).toBe(2);
    expect(matrix.totalDueSoon).toBe(2);
    expect(matrix.totalActiveAssignments).toBe(4);
  });

  it('filters columns cleanly by category (alphabet, middle_school, gcse)', () => {
    const releases: Record<string, ClassLevelRelease> = {
      'alpha-01': makeRelease('alpha-01', { releaseAt: '2026-10-01T00:00:00.000Z' }),
      'alpha-02': makeRelease('alpha-02', { releaseAt: '2026-10-02T00:00:00.000Z' }),
      'ms-articles-1': makeRelease('ms-articles-1', { releaseAt: '2026-10-03T00:00:00.000Z' }),
      'gcse-theme-1': makeRelease('gcse-theme-1', { releaseAt: '2026-10-04T00:00:00.000Z' }),
      'gcse-verbs-present': makeRelease('gcse-verbs-present', {
        releaseAt: '2026-10-05T00:00:00.000Z',
      }),
    };

    const alphabetMatrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases,
      progressRecords: [],
      category: 'alphabet',
      now: NOW,
    });
    expect(alphabetMatrix.columns.map((c) => c.level.id)).toEqual(['alpha-02', 'alpha-01']);

    const middleMatrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases,
      progressRecords: [],
      category: 'middle_school',
      now: NOW,
    });
    expect(middleMatrix.columns.map((c) => c.level.id)).toEqual(['ms-articles-1']);

    const gcseMatrix = buildHomeworkMatrix({
      students: STUDENTS,
      releases,
      progressRecords: [],
      category: 'gcse',
      now: NOW,
    });
    expect(gcseMatrix.columns.map((c) => c.level.id)).toEqual([
      'gcse-verbs-present',
      'gcse-theme-1',
    ]);
  });

  it('aggregates GCSE grade bands (G1–3..G8–9) from progressRecords and learningEvents', () => {
    const progressRecords: ChildLevelProgressRecord[] = [
      // Foundation exam with low score -> basic (G1–3)
      {
        childId: 'child-1',
        levelId: 'gcse-exam-foundation',
        completed: true,
        starsEarned: 1,
        bestScore: 48,
        completedAt: '2026-10-10T10:00:00.000Z',
      },
      // Theme module with 65% -> intermediate (G4–5)
      {
        childId: 'stu-2',
        levelId: 'gcse-theme-1',
        completed: true,
        starsEarned: 2,
        bestScore: 65,
        completedAt: '2026-10-11T10:00:00.000Z',
      },
      // Higher exam with 82% -> advanced (G6–7)
      {
        childId: 'child-1',
        levelId: 'gcse-exam-higher',
        completed: true,
        starsEarned: 2,
        bestScore: 82,
        completedAt: '2026-10-12T10:00:00.000Z',
      },
      // Verbs module with 94% -> extra (G8–9)
      {
        childId: 'child-1',
        levelId: 'gcse-verbs-present',
        completed: true,
        starsEarned: 3,
        bestScore: 94,
        completedAt: '2026-10-13T10:00:00.000Z',
      },
    ];

    const learningEvents: ChildLearningEventRecord[] = [
      {
        id: 'evt-1',
        childId: 'stu-2',
        classroomId: 'cls-1',
        eventType: 'mini_game_round',
        targetId: 'gcse-theme-2',
        metadata: { difficulty: 'intermediate', scorePercent: 75, completed: true },
        createdAt: '2026-10-14T09:00:00.000Z',
      },
      {
        id: 'evt-2',
        childId: 'child-1',
        classroomId: 'cls-1',
        eventType: 'mini_game_round',
        targetId: 'gcse-verbs-past',
        metadata: { difficulty: 'extra', scorePercent: 98 },
        createdAt: '2026-10-14T11:00:00.000Z',
      },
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
    expect(matrix.gcseGradeBands).toHaveLength(4);

    const basic = matrix.gcseGradeBands.find((b) => b.band === 'basic')!;
    const intermediate = matrix.gcseGradeBands.find((b) => b.band === 'intermediate')!;
    const advanced = matrix.gcseGradeBands.find((b) => b.band === 'advanced')!;
    const extra = matrix.gcseGradeBands.find((b) => b.band === 'extra')!;

    expect(basic.gradeRange).toBe('G1–3');
    expect(basic.attempts).toBe(1);
    expect(basic.completedModules).toBe(1);
    expect(basic.averageScore).toBe(48);

    expect(intermediate.gradeRange).toBe('G4–5');
    expect(intermediate.attempts).toBe(2);
    expect(intermediate.completedModules).toBe(2);
    expect(intermediate.averageScore).toBe(70); // avg(65, 75)

    expect(advanced.gradeRange).toBe('G6–7');
    expect(advanced.attempts).toBe(1);
    expect(advanced.completedModules).toBe(1);
    expect(advanced.averageScore).toBe(82);

    expect(extra.gradeRange).toBe('G8–9');
    expect(extra.attempts).toBe(2);
    expect(extra.completedModules).toBe(1);
    expect(extra.averageScore).toBe(96); // avg(94, 98)
  });
});
