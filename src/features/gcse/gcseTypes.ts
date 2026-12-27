import {
  GCSE_ALL_LEVEL_IDS,
  type GcsePronoun,
  type GcseVerbEntry,
  type GcseVocabItem,
} from '../../core/gcseCurriculum';
import {
  getDueNextAssignments,
  isReleaseCurrentlyActive,
  type DueAssignment,
} from '../../core/levelRelease';
import type { Classroom, HomeworkCategory } from '../../core/types';

export interface ModuleCompletionPayload {
  levelId: string;
  correctCount: number;
  totalCount: number;
  gameMode: string;
  isHigher?: boolean;
}

export interface CompletionState {
  levelId: string;
  correctCount: number;
  totalCount: number;
  accuracyPct: number;
  stars: 1 | 2 | 3;
  isHigher: boolean;
}

export interface VocabQuestion {
  item: GcseVocabItem;
  direction: 'el-to-en' | 'en-to-el';
  prompt: string;
  correctAnswer: string;
  options: string[];
}

export interface VerbDrillQuestion {
  verb: GcseVerbEntry;
  pronoun: GcsePronoun;
  correctForm: string;
  options: string[];
}

export interface ShuffledTile {
  uid: string;
  text: string;
}

export function scoreToStars(pct: number): 1 | 2 | 3 {
  if (!Number.isFinite(pct)) return 1;
  if (pct >= 85) return 3;
  if (pct >= 60) return 2;
  return 1;
}

export function buildGcseCompletionState(payload: ModuleCompletionPayload): CompletionState {
  const safeTotal = Number.isFinite(payload.totalCount) ? payload.totalCount : 0;
  const safeCorrect = Number.isFinite(payload.correctCount)
    ? Math.max(0, Math.min(Math.max(0, safeTotal), payload.correctCount))
    : 0;
  const accuracyPct = safeTotal > 0 ? Math.round((safeCorrect / safeTotal) * 100) : 100;
  const stars = scoreToStars(accuracyPct);
  return {
    levelId: payload.levelId,
    correctCount: safeCorrect,
    totalCount: Math.max(0, safeTotal),
    accuracyPct,
    stars,
    isHigher: Boolean(payload.isHigher),
  };
}

export function getGcseDueAssignments(
  isSchoolLinked: boolean,
  classroom: Classroom | null,
  completedLevelIds: Set<string>,
): DueAssignment[] {
  if (!isSchoolLinked || !classroom) return [];
  return getDueNextAssignments({
    releases: classroom.releases ?? {},
    completedLevelIds,
    category: 'gcse' as HomeworkCategory,
  });
}

export function isGcseModuleUnlocked(
  id: string,
  completedLevelIds: Set<string>,
  isSchoolLinked: boolean,
  classroom: Classroom | null,
): boolean {
  if (completedLevelIds.has(id)) return true; // Permanent replay for completed modules
  if (!isSchoolLinked || !classroom) return true; // Family Mode: open study
  return isReleaseCurrentlyActive(classroom.releases?.[id]);
}

export function getMasteredGcseCount(completedLevelIds: Set<string>): number {
  return GCSE_ALL_LEVEL_IDS.filter((id) => completedLevelIds.has(id)).length;
}

export function getNextGcseDueLevelId(
  levelId: string | undefined,
  dueAssignments: DueAssignment[],
  isUnlocked: (id: string) => boolean,
): string | null {
  const nextDue = dueAssignments.find((a) => !a.isCompleted && a.level.id !== levelId);
  if (nextDue) return nextDue.level.id;

  if (!levelId) return null;
  const currentIdx = GCSE_ALL_LEVEL_IDS.indexOf(levelId as (typeof GCSE_ALL_LEVEL_IDS)[number]);
  if (currentIdx >= 0) {
    for (let i = currentIdx + 1; i < GCSE_ALL_LEVEL_IDS.length; i += 1) {
      const candidate = GCSE_ALL_LEVEL_IDS[i];
      if (isUnlocked(candidate)) return candidate;
    }
  }
  return null;
}
