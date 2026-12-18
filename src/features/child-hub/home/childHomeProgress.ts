import { CURRICULUM_LEVELS, resolveLevelState } from '../../../core/levelRelease';
import type { ChildProfile, Classroom } from '../../../core/types';

export interface ChildHomeProgress {
  currentLevel: number;
  hasUnplayedUnlockedLevel: boolean;
}

export function computeChildHomeProgress(
  activeChild: ChildProfile | undefined,
  releases: Classroom['releases'] | undefined,
): ChildHomeProgress {
  if (!activeChild) {
    return { currentLevel: 1, hasUnplayedUnlockedLevel: false };
  }

  const completedSet = new Set(activeChild.completedLevelIds);
  let resolvedCurrent: number | null = null;
  let foundUnplayedUnlocked = false;

  CURRICULUM_LEVELS.forEach((level, idx) => {
    const prevLevelId = idx > 0 ? CURRICULUM_LEVELS[idx - 1].id : undefined;
    const state = resolveLevelState({
      classroomId: activeChild.classroomId,
      level,
      completedLevelIds: completedSet,
      prevLevelId,
      classRelease: activeChild.classroomId ? releases?.[level.id] : undefined,
    });

    if (state === 'current' || state === 'unlocked') {
      foundUnplayedUnlocked = true;
      if (resolvedCurrent === null || state === 'current') {
        resolvedCurrent = level.levelIndex;
      }
    }
  });

  const fallbackLevel = Math.min(
    CURRICULUM_LEVELS.length,
    activeChild.completedLevelIds.length + 1,
  );

  return {
    currentLevel: resolvedCurrent ?? fallbackLevel,
    hasUnplayedUnlockedLevel: foundUnplayedUnlocked,
  };
}
