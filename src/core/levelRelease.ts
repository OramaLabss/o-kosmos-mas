import type {
  ClassLevelRelease,
  CurriculumLevel,
  HomeworkCategory,
  LevelAvailability,
} from './types';
import {
  ALL_RELEASEABLE_LEVELS,
  ALPHABET_LEVELS,
  CURRICULUM_LEVELS,
  GCSE_LEVELS,
  MIDDLE_SCHOOL_LEVELS,
  SPELLING_LEVELS,
  WORDS_LEVELS,
} from './data/levels';
export { AESOP_FABLES } from './aesopFablesData';
export {
  ALL_RELEASEABLE_LEVELS,
  ALPHABET_LEVELS,
  CURRICULUM_LEVELS,
  GCSE_LEVELS,
  MIDDLE_SCHOOL_LEVELS,
  SPELLING_LEVELS,
  WORDS_LEVELS,
};

export interface DueAssignment {
  level: CurriculumLevel;
  release: ClassLevelRelease;
  category: HomeworkCategory;
  isLatestRelease: boolean;
  isCompleted: boolean;
  isOverdue: boolean;
  releaseAt: string | null;
  dueAt: string | null;
}

export function isReleaseCurrentlyActive(
  release: ClassLevelRelease | undefined,
  now: Date = new Date(),
): boolean {
  if (!release || release.status === 'locked') {
    return false;
  }
  if (!release.releaseAt) {
    return true;
  }
  const releaseTime = new Date(release.releaseAt).getTime();
  if (Number.isNaN(releaseTime)) {
    return false;
  }
  return releaseTime <= now.getTime();
}

export function resolveLevelState(params: {
  classroomId: string | null;
  level: CurriculumLevel;
  completedLevelIds: Set<string>;
  prevLevelId?: string;
  classRelease?: ClassLevelRelease;
  now?: Date;
}): LevelAvailability {
  const { classroomId, level, completedLevelIds, prevLevelId, classRelease, now = new Date() } =
    params;

  if (classroomId) {
    if (!isReleaseCurrentlyActive(classRelease, now)) {
      return 'teacher_locked';
    }

    if (completedLevelIds.has(level.id)) {
      return 'completed';
    }

    const prevDone =
      level.levelIndex === 1 || (prevLevelId ? completedLevelIds.has(prevLevelId) : true);
    return prevDone ? 'current' : 'unlocked';
  }

  if (completedLevelIds.has(level.id)) {
    return 'completed';
  }

  if (level.levelIndex === 1 || (prevLevelId && completedLevelIds.has(prevLevelId))) {
    return 'current';
  }

  return 'sequence_locked';
}

function parseTimestamp(iso: string | null | undefined): number | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime();
  return Number.isNaN(ms) ? null : ms;
}

function toUtcCalendarDay(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

export function getDueNextAssignments(params: {
  releases: Record<string, ClassLevelRelease>;
  completedLevelIds: Set<string>;
  now?: Date;
  category?: HomeworkCategory;
}): DueAssignment[] {
  const { releases, completedLevelIds, now = new Date(), category } = params;
  const nowMs = now.getTime();

  const activeEntries: { level: CurriculumLevel; release: ClassLevelRelease; releaseMs: number | null }[] = [];
  for (const level of ALL_RELEASEABLE_LEVELS) {
    const levelCategory: HomeworkCategory = level.category ?? 'odyssey';
    if (category && levelCategory !== category) {
      continue;
    }
    const release = releases[level.id];
    if (!isReleaseCurrentlyActive(release, now)) {
      continue;
    }
    activeEntries.push({
      level,
      release,
      releaseMs: parseTimestamp(release.releaseAt),
    });
  }

  let latestReleaseMs: number | null = null;
  for (const entry of activeEntries) {
    if (entry.releaseMs !== null && (latestReleaseMs === null || entry.releaseMs > latestReleaseMs)) {
      latestReleaseMs = entry.releaseMs;
    }
  }
  const latestCalendarDay = latestReleaseMs !== null ? toUtcCalendarDay(latestReleaseMs) : null;

  const assignments: DueAssignment[] = activeEntries.map(({ level, release, releaseMs }) => {
    const isCompleted = completedLevelIds.has(level.id);
    const dueAt = release.dueAt ?? null;
    const dueMs = parseTimestamp(dueAt);
    const isOverdue = dueMs !== null && dueMs < nowMs && !isCompleted;
    const isLatestRelease =
      latestCalendarDay !== null &&
      releaseMs !== null &&
      toUtcCalendarDay(releaseMs) === latestCalendarDay;

    return {
      level,
      release,
      category: level.category ?? 'odyssey',
      isLatestRelease,
      isCompleted,
      isOverdue,
      releaseAt: release.releaseAt ?? null,
      dueAt,
    };
  });

  const getTier = (item: DueAssignment): number => {
    if (!item.isCompleted && item.isLatestRelease) return 0;
    if (!item.isCompleted && !item.isLatestRelease) return 1;
    if (item.isCompleted && item.isLatestRelease) return 2;
    return 3;
  };

  assignments.sort((a, b) => {
    const tierDiff = getTier(a) - getTier(b);
    if (tierDiff !== 0) return tierDiff;

    const tier = getTier(a);
    if (tier === 0 || tier === 1) {
      const dueA = parseTimestamp(a.dueAt);
      const dueB = parseTimestamp(b.dueAt);
      if (dueA !== null && dueB !== null && dueA !== dueB) {
        return dueA - dueB;
      }
      if (dueA !== null && dueB === null) return -1;
      if (dueA === null && dueB !== null) return 1;

      if (tier === 1) {
        const relA = parseTimestamp(a.releaseAt) ?? -Infinity;
        const relB = parseTimestamp(b.releaseAt) ?? -Infinity;
        if (relA !== relB) return relB - relA;
      }
      return a.level.levelIndex - b.level.levelIndex;
    }

    if (tier === 3) {
      const relA = parseTimestamp(a.releaseAt);
      const relB = parseTimestamp(b.releaseAt);
      const dayA = relA !== null ? toUtcCalendarDay(relA) : '';
      const dayB = relB !== null ? toUtcCalendarDay(relB) : '';
      if (dayA !== dayB) return dayB.localeCompare(dayA);
    }

    return a.level.levelIndex - b.level.levelIndex;
  });

  return assignments;
}

export function getNextScheduledRelease(
  releases: Record<string, ClassLevelRelease>,
): { level: CurriculumLevel; release: ClassLevelRelease } | null {
  for (const level of ALL_RELEASEABLE_LEVELS) {
    const rel = releases[level.id];
    if (rel && rel.status === 'scheduled') {
      return { level, release: rel };
    }
  }
  return null;
}

