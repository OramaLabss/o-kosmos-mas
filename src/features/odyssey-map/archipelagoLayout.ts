import type { GreekAudioId } from '../../core/greekAudioCatalog';
import { ISLAND_QUESTS, type IslandQuestDef } from '../../core/islandQuests';
import { CURRICULUM_LEVELS, resolveLevelState } from '../../core/levelRelease';
import type { ChildProfile, Classroom, CurriculumLevel, LevelAvailability } from '../../core/types';
import { formatScheduledDate } from '../../utils/dateFormatting';

export const AEGEAN_SCENERY_WORDS: GreekAudioId[] = [
  'word_karavi',
  'word_delfini',
  'word_thalassa',
  'word_ilios',
  'word_elia',
];

export const TOTAL_POSSIBLE_STARS = CURRICULUM_LEVELS.length * 3;

export interface ArchipelagoNodePos {
  leftPct: number;
  topPx: number;
}

export const ARCHIPELAGO_NODE_LAYOUT: Record<string, ArchipelagoNodePos> = {
  'level-1': { leftPct: 9, topPx: 168 },
  'level-2': { leftPct: 25, topPx: 178 },
  'level-3': { leftPct: 19, topPx: 422 },
  'level-4': { leftPct: 36, topPx: 428 },
  'level-5': { leftPct: 53, topPx: 356 },
  'level-6': { leftPct: 69, topPx: 426 },
  'level-7': { leftPct: 77, topPx: 150 },
  'level-8': { leftPct: 92, topPx: 372 },
};

export interface SteppingStone {
  x: number;
  y: number;
  rot: number;
  w: number;
  h: number;
}

export const STEPPING_STONES: SteppingStone[] = [
  // Trail 1 -> 2 (Olive hills)
  { x: 158, y: 248, rot: -10, w: 30, h: 18 },
  { x: 205, y: 240, rot: 8, w: 32, h: 18 },
  { x: 252, y: 252, rot: 14, w: 30, h: 18 },
  // Trail 2 -> 3 (Cove descent)
  { x: 312, y: 315, rot: 25, w: 30, h: 18 },
  { x: 292, y: 368, rot: -20, w: 32, h: 18 },
  { x: 255, y: 425, rot: -14, w: 30, h: 18 },
  // Trail 3 -> 4 (Harbor channel)
  { x: 282, y: 502, rot: 12, w: 32, h: 19 },
  { x: 334, y: 516, rot: 4, w: 34, h: 19 },
  { x: 384, y: 512, rot: -6, w: 32, h: 19 },
  // Trail 4 -> 5 (Bridge to Pattern Island)
  { x: 486, y: 492, rot: -16, w: 32, h: 19 },
  { x: 534, y: 468, rot: -18, w: 34, h: 19 },
  { x: 582, y: 446, rot: -12, w: 32, h: 19 },
  // Trail 5 -> 6 (Pattern Island to Delphi Bay)
  { x: 690, y: 454, rot: 18, w: 32, h: 19 },
  { x: 738, y: 484, rot: 20, w: 34, h: 19 },
  { x: 784, y: 506, rot: 10, w: 32, h: 19 },
  // Trail 6 -> 7 (Ascent to Mount Olympus)
  { x: 868, y: 458, rot: -28, w: 30, h: 18 },
  { x: 888, y: 396, rot: -12, w: 30, h: 18 },
  { x: 904, y: 332, rot: 8, w: 30, h: 18 },
  // Trail 7 -> 8 (Olympus ridge to Ithaca)
  { x: 988, y: 278, rot: 26, w: 30, h: 18 },
  { x: 1034, y: 332, rot: 32, w: 30, h: 18 },
  { x: 1072, y: 392, rot: 22, w: 30, h: 18 },
];

export interface LockedMessage {
  el: string;
  en: string;
}

export interface ResolvedLevelItem {
  level: CurriculumLevel;
  state: LevelAvailability;
  starsEarned: number;
  lockedReason: LockedMessage | null;
}

export function resolveOdysseyLevels(
  activeChild: ChildProfile | undefined,
  classroom: Classroom | null,
): ResolvedLevelItem[] {
  if (!activeChild) return [];
  const completedSet = new Set(activeChild.completedLevelIds);

  return CURRICULUM_LEVELS.map((level, idx) => {
    const prevLevelId = idx > 0 ? CURRICULUM_LEVELS[idx - 1].id : undefined;
    const classRelease = classroom?.releases[level.id];
    const teacherLabel = classroom?.teacherDisplayName || 'your teacher';
    const state = resolveLevelState({
      classroomId: activeChild.classroomId,
      level,
      completedLevelIds: completedSet,
      prevLevelId,
      classRelease,
    });

    let lockedReason: LockedMessage | null = null;
    if (state === 'teacher_locked') {
      if (classRelease?.status === 'scheduled' && classRelease.releaseAt) {
        lockedReason = {
          el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
          en: `Unlocks with ${teacherLabel} • ${formatScheduledDate(classRelease.releaseAt)}`,
        };
      } else {
        lockedReason = {
          el: 'Θα το ξεκλειδώσει η δασκάλα σου!',
          en: `Unlocks with ${teacherLabel} • Term ${level.termNumber}`,
        };
      }
    } else if (state === 'sequence_locked') {
      lockedReason = {
        el: `Ολοκλήρωσε πρώτα το Επίπεδο ${level.levelIndex - 1}!`,
        en: `Complete Level ${level.levelIndex - 1} first to unlock ${level.islandName}!`,
      };
    }

    return {
      level,
      state,
      starsEarned: activeChild.levelStars[level.id] ?? 0,
      lockedReason,
    };
  });
}

export function getDefaultSelectedLevelId(resolvedLevels: ResolvedLevelItem[]): string {
  const current = resolvedLevels.find((r) => r.state === 'current');
  if (current) return current.level.id;
  const unlocked = resolvedLevels.find((r) => r.state === 'unlocked');
  if (unlocked) return unlocked.level.id;
  const lastCompleted = [...resolvedLevels].reverse().find((r) => r.state === 'completed');
  return lastCompleted?.level.id ?? CURRICULUM_LEVELS[0].id;
}

export function getEarnedStarsTotal(activeChild: ChildProfile): number {
  return CURRICULUM_LEVELS.reduce(
    (sum, lvl) => sum + (activeChild.levelStars[lvl.id] ?? 0),
    0,
  );
}

export function getIslandQuest(levelId: string | undefined): IslandQuestDef | null {
  if (!levelId) return null;
  return ISLAND_QUESTS[levelId] ?? null;
}

export function getCalloutLeftPct(termNumber: 1 | 2 | 3 | undefined): number {
  if (termNumber === 1) return 48;
  if (termNumber === 3) return 53;
  return 51;
}
