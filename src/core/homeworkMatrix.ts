import {
  GCSE_DIFFICULTY_META,
  GCSE_DIFFICULTY_ORDER,
  type GcseDifficulty,
} from './gcseCurriculum';
import { ALL_RELEASEABLE_LEVELS, isReleaseCurrentlyActive } from './levelRelease';
import type {
  ClassLevelRelease,
  ClassroomStudentSummary,
  CurriculumLevel,
  HomeworkCategory,
} from './types';
import type { ChildLearningEventRecord } from '../services/analyticsTracker';

export interface ChildLevelProgressRecord {
  childId: string;
  levelId: string;
  completed: boolean;
  starsEarned: number;
  bestScore: number | null;
  completedAt: string | null;
}

export type HomeworkCellStatus =
  | 'done_on_time'
  | 'done_late'
  | 'overdue'
  | 'due_soon'
  | 'open'
  | 'scheduled';

export interface GcseGradeBandSummary {
  band: GcseDifficulty;
  labelEn: string;
  gradeRange: string;
  attempts: number;
  averageScore: number | null;
  completedModules: number;
}

export interface HomeworkMatrixColumn {
  level: CurriculumLevel;
  release: ClassLevelRelease;
  isActive: boolean;
  completedCount: number;
  completionPercent: number;
  overdueCount: number;
}

export interface HomeworkMatrixCell {
  levelId: string;
  status: HomeworkCellStatus;
  starsEarned: number;
  bestScore: number | null;
  completedAt: string | null;
}

export interface HomeworkMatrixStudentRow {
  student: ClassroomStudentSummary;
  cells: Record<string, HomeworkMatrixCell>;
  completedCount: number;
  activeCount: number;
  overdueCount: number;
  completionPercent: number;
}

export interface HomeworkMatrixResult {
  columns: HomeworkMatrixColumn[];
  rows: HomeworkMatrixStudentRow[];
  overallCompletionPercent: number;
  totalOnTime: number;
  totalLate: number;
  totalOverdue: number;
  totalDueSoon: number;
  totalActiveAssignments: number;
  gcseGradeBands: GcseGradeBandSummary[];
  hasGcseActivity: boolean;
}

const DUE_SOON_WINDOW_MS = 3 * 24 * 60 * 60 * 1000;

function parseTimestamp(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function isValidGcseDifficulty(val: unknown): val is GcseDifficulty {
  return val === 'basic' || val === 'intermediate' || val === 'advanced' || val === 'extra';
}

function resolveScoreFromRecord(record: ChildLevelProgressRecord): number {
  if (typeof record.bestScore === 'number' && Number.isFinite(record.bestScore)) {
    return record.bestScore;
  }
  if (record.starsEarned >= 3) return 95;
  if (record.starsEarned === 2) return 78;
  if (record.starsEarned === 1) return 60;
  return 40;
}

function resolveGcseBandForProgress(record: ChildLevelProgressRecord): GcseDifficulty {
  const score = resolveScoreFromRecord(record);

  if (record.levelId === 'gcse-exam-foundation') {
    return score >= 55 ? 'intermediate' : 'basic';
  }
  if (record.levelId === 'gcse-exam-higher') {
    return score >= 90 ? 'extra' : 'advanced';
  }

  if (score >= 90) return 'extra';
  if (score >= 75) return 'advanced';
  if (score >= 55) return 'intermediate';
  return 'basic';
}

function classifyCellStatus(params: {
  release: ClassLevelRelease;
  progress: ChildLevelProgressRecord | undefined;
  now: Date;
}): HomeworkCellStatus {
  const { release, progress, now } = params;

  if (!isReleaseCurrentlyActive(release, now)) {
    return 'scheduled';
  }

  const dueMs = parseTimestamp(release.dueAt);

  if (progress?.completed) {
    const completedMs = parseTimestamp(progress.completedAt);
    if (dueMs !== null && completedMs !== null && completedMs > dueMs) {
      return 'done_late';
    }
    return 'done_on_time';
  }

  if (dueMs !== null) {
    const nowMs = now.getTime();
    if (dueMs < nowMs) {
      return 'overdue';
    }
    if (dueMs - nowMs <= DUE_SOON_WINDOW_MS) {
      return 'due_soon';
    }
  }

  return 'open';
}

export function buildHomeworkMatrix(params: {
  students: ClassroomStudentSummary[];
  releases: Record<string, ClassLevelRelease>;
  progressRecords: ChildLevelProgressRecord[];
  learningEvents?: ChildLearningEventRecord[];
  category?: HomeworkCategory | 'all';
  now?: Date;
}): HomeworkMatrixResult {
  const {
    students,
    releases,
    progressRecords,
    learningEvents = [],
    category = 'all',
    now = new Date(),
  } = params;

  // 1. Select non-locked released levels (filtered by category if specified)
  const releasedLevels = ALL_RELEASEABLE_LEVELS.filter((lvl) => {
    const lvlCategory: HomeworkCategory = lvl.category ?? 'odyssey';
    if (category !== 'all' && lvlCategory !== category) {
      return false;
    }
    const rel = releases[lvl.id];
    return Boolean(rel && rel.status !== 'locked');
  }).sort((a, b) => {
    const relA = parseTimestamp(releases[a.id]?.releaseAt);
    const relB = parseTimestamp(releases[b.id]?.releaseAt);
    if (relA !== null && relB !== null && relA !== relB) {
      return relB - relA;
    }
    if (relA !== null && relB === null) return -1;
    if (relA === null && relB !== null) return 1;
    return a.levelIndex - b.levelIndex;
  });

  // 2. Index progress records by `${childId}::${levelId}`
  const progressByKey = new Map<string, ChildLevelProgressRecord>();
  for (const rec of progressRecords) {
    progressByKey.set(`${rec.childId}::${rec.levelId}`, rec);
  }

  // 3. Build student rows and track column & overall counters
  const colCompletedCounts = new Map<string, number>();
  const colOverdueCounts = new Map<string, number>();
  let totalOnTime = 0;
  let totalLate = 0;
  let totalOverdue = 0;
  let totalDueSoon = 0;
  let totalCompletedActiveCells = 0;
  let totalActiveCells = 0;

  const rows: HomeworkMatrixStudentRow[] = students.map((student) => {
    const childKey = student.linkedChildId ?? student.id;
    const cells: Record<string, HomeworkMatrixCell> = {};
    let completedCount = 0;
    let activeCount = 0;
    let overdueCount = 0;

    for (const level of releasedLevels) {
      const release = releases[level.id];
      const progress =
        progressByKey.get(`${childKey}::${level.id}`) ??
        (childKey !== student.id ? progressByKey.get(`${student.id}::${level.id}`) : undefined);

      const status = classifyCellStatus({ release, progress, now });

      cells[level.id] = {
        levelId: level.id,
        status,
        starsEarned: progress?.starsEarned ?? 0,
        bestScore: progress?.bestScore ?? null,
        completedAt: progress?.completedAt ?? null,
      };

      if (status !== 'scheduled') {
        activeCount += 1;
        totalActiveCells += 1;
      }

      if (status === 'done_on_time') {
        completedCount += 1;
        totalOnTime += 1;
        totalCompletedActiveCells += 1;
        colCompletedCounts.set(level.id, (colCompletedCounts.get(level.id) ?? 0) + 1);
      } else if (status === 'done_late') {
        completedCount += 1;
        totalLate += 1;
        totalCompletedActiveCells += 1;
        colCompletedCounts.set(level.id, (colCompletedCounts.get(level.id) ?? 0) + 1);
      } else if (status === 'overdue') {
        overdueCount += 1;
        totalOverdue += 1;
        colOverdueCounts.set(level.id, (colOverdueCounts.get(level.id) ?? 0) + 1);
      } else if (status === 'due_soon') {
        totalDueSoon += 1;
      }
    }

    const completionPercent =
      activeCount > 0 ? Math.round((completedCount / activeCount) * 100) : 0;

    return {
      student,
      cells,
      completedCount,
      activeCount,
      overdueCount,
      completionPercent,
    };
  });

  // 4. Build column summaries
  const columns: HomeworkMatrixColumn[] = releasedLevels.map((level) => {
    const release = releases[level.id];
    const isActive = isReleaseCurrentlyActive(release, now);
    const completedCount = colCompletedCounts.get(level.id) ?? 0;
    const overdueCount = colOverdueCounts.get(level.id) ?? 0;
    const completionPercent =
      students.length > 0 ? Math.round((completedCount / students.length) * 100) : 0;

    return {
      level,
      release,
      isActive,
      completedCount,
      completionPercent,
      overdueCount,
    };
  });

  const totalActiveAssignments = columns.filter((col) => col.isActive).length;
  const overallCompletionPercent =
    totalActiveCells > 0 ? Math.round((totalCompletedActiveCells / totalActiveCells) * 100) : 0;

  // 5. Aggregate GCSE Grade-Band Tracker (G1–3 Basic, G4–5 Intermediate, G6–7 Advanced, G8–9 Extra)
  const bandBuckets: Record<
    GcseDifficulty,
    { attempts: number; scores: number[]; completedModules: number }
  > = {
    basic: { attempts: 0, scores: [], completedModules: 0 },
    intermediate: { attempts: 0, scores: [], completedModules: 0 },
    advanced: { attempts: 0, scores: [], completedModules: 0 },
    extra: { attempts: 0, scores: [], completedModules: 0 },
  };

  const countedCompletedModuleKeys = new Set<string>();

  for (const record of progressRecords) {
    if (!record.levelId.startsWith('gcse-')) continue;
    if (!record.completed && record.bestScore === null && record.starsEarned <= 0) continue;

    const band = resolveGcseBandForProgress(record);
    const bucket = bandBuckets[band];
    bucket.attempts += 1;
    if (typeof record.bestScore === 'number' && Number.isFinite(record.bestScore)) {
      bucket.scores.push(record.bestScore);
    }
    if (record.completed) {
      bucket.completedModules += 1;
      countedCompletedModuleKeys.add(`${record.childId}::${record.levelId}`);
    }
  }

  for (const evt of learningEvents) {
    const meta = evt.metadata;
    if (!meta) continue;
    const difficulty = meta.difficulty;
    if (!isValidGcseDifficulty(difficulty)) continue;

    const bucket = bandBuckets[difficulty];
    bucket.attempts += 1;

    const rawScore = meta.scorePercent ?? meta.score;
    if (typeof rawScore === 'number' && Number.isFinite(rawScore)) {
      bucket.scores.push(rawScore);
    }

    if (meta.completed === true) {
      const moduleKey = `${evt.childId}::${evt.targetId}`;
      if (!countedCompletedModuleKeys.has(moduleKey)) {
        countedCompletedModuleKeys.add(moduleKey);
        bucket.completedModules += 1;
      }
    }
  }

  const gcseGradeBands: GcseGradeBandSummary[] = GCSE_DIFFICULTY_ORDER.map((band) => {
    const meta = GCSE_DIFFICULTY_META[band];
    const bucket = bandBuckets[band];
    const averageScore =
      bucket.scores.length > 0
        ? Math.round(bucket.scores.reduce((sum, val) => sum + val, 0) / bucket.scores.length)
        : null;

    return {
      band,
      labelEn: meta.labelEn,
      gradeRange: meta.shortBand,
      attempts: bucket.attempts,
      averageScore,
      completedModules: bucket.completedModules,
    };
  });

  const hasGcseActivity = gcseGradeBands.some(
    (b) => b.attempts > 0 || b.completedModules > 0,
  );

  return {
    columns,
    rows,
    overallCompletionPercent,
    totalOnTime,
    totalLate,
    totalOverdue,
    totalDueSoon,
    totalActiveAssignments,
    gcseGradeBands,
    hasGcseActivity,
  };
}
