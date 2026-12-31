import {
  MIDDLE_SCHOOL_LEVELS,
  isReleaseCurrentlyActive,
  type DueAssignment,
} from '../../core/levelRelease';
import type {
  GreekArticle,
  MiddleSchoolGameKind,
  MsSentenceItem,
} from '../../core/middleSchoolCurriculum';
import type {
  Classroom,
  CurriculumLevel,
  LevelAvailability,
} from '../../core/types';
import { deterministicShuffle, hashString } from '../../utils/deterministicRandom';

export type GameAnswerStatus = 'idle' | 'correct' | 'wrong';

export interface GameGroupMeta {
  kind: MiddleSchoolGameKind;
  titleEl: string;
  titleEn: string;
  subtitleEn: string;
  accentBg: string;
  accentBorder: string;
  accentText: string;
  emoji: string;
}

export interface ArticleOption {
  article: GreekArticle;
  labelEn: string;
  endingsHint: string;
  colorClass: string;
}

export interface ShuffledTile {
  tileId: string;
  token: string;
}

export const GAME_GROUPS: GameGroupMeta[] = [
  {
    kind: 'articles',
    titleEl: 'Άρθρα ο / η / το',
    titleEn: 'Articles & Gender',
    subtitleEn: 'Match masculine, feminine & neutral Greek nouns',
    accentBg: 'bg-sky-50',
    accentBorder: 'border-sky-300',
    accentText: 'text-sky-800',
    emoji: '🏷️',
  },
  {
    kind: 'sentences',
    titleEl: 'Φτιάξε την Πρόταση',
    titleEn: 'Sentence Builder',
    subtitleEn: 'Order Greek word tiles into natural Year 3–6 sentences',
    accentBg: 'bg-amber-50',
    accentBorder: 'border-amber-300',
    accentText: 'text-amber-900',
    emoji: '🧩',
  },
  {
    kind: 'dialogue',
    titleEl: 'Μικροί Διάλογοι',
    titleEn: 'Mini Dialogues',
    subtitleEn: 'Pick the natural Greek reply around town & at school',
    accentBg: 'bg-emerald-50',
    accentBorder: 'border-emerald-300',
    accentText: 'text-emerald-900',
    emoji: '💬',
  },
];

export const ARTICLE_OPTIONS: ArticleOption[] = [
  {
    article: 'ο',
    labelEn: 'Masculine',
    endingsHint: '-ος / -ας / -ης',
    colorClass: 'border-sky-400 bg-sky-50 text-sky-900 hover:bg-sky-100',
  },
  {
    article: 'η',
    labelEn: 'Feminine',
    endingsHint: '-α / -η',
    colorClass: 'border-rose-400 bg-rose-50 text-rose-900 hover:bg-rose-100',
  },
  {
    article: 'το',
    labelEn: 'Neutral',
    endingsHint: '-ο / -ι / -μα',
    colorClass: 'border-emerald-400 bg-emerald-50 text-emerald-900 hover:bg-emerald-100',
  },
];

export function normalizeGreekText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function calculateStars(correctFirstTry: number, total: number): number {
  if (!Number.isFinite(total) || total <= 0) return 3;
  const safeCorrect = Number.isFinite(correctFirstTry)
    ? Math.max(0, Math.min(total, correctFirstTry))
    : 0;
  const ratio = safeCorrect / total;
  if (ratio >= 0.85) return 3;
  if (ratio >= 0.6) return 2;
  return 1;
}

export function buildShuffledSentenceTiles(item: MsSentenceItem): ShuffledTile[] {
  const tokens = Array.isArray(item?.tokensEl) ? item.tokensEl : [];
  const base: ShuffledTile[] = tokens.map((token, idx) => ({
    tileId: `${item.id}-t-${idx}`,
    token,
  }));
  const shuffled = deterministicShuffle(base, hashString(item?.id ?? ''));
  // Ensure shuffled order differs from exact solution order when distinct tokens exist
  if (
    shuffled.length > 1 &&
    shuffled.every((t, idx) => t.token === tokens[idx])
  ) {
    const swapped = [...shuffled];
    const swapIdx = swapped.findIndex((t, idx) => idx > 0 && t.token !== swapped[0].token);
    const targetIdx = swapIdx > 0 ? swapIdx : swapped.length - 1;
    const first = swapped[0];
    swapped[0] = swapped[targetIdx];
    swapped[targetIdx] = first;
    return swapped;
  }
  return shuffled;
}

export function getModuleAvailability(
  level: CurriculumLevel,
  idx: number,
  isSchoolLinked: boolean,
  classroom: Classroom | null,
  completedLevelIds: Set<string>,
): LevelAvailability {
  const prevLevel = idx > 0 ? MIDDLE_SCHOOL_LEVELS[idx - 1] : undefined;
  const isPrevCompleted = prevLevel !== undefined && completedLevelIds.has(prevLevel.id);

  if (isSchoolLinked && classroom) {
    const release = classroom.releases?.[level.id];
    if (!isReleaseCurrentlyActive(release)) {
      return 'teacher_locked';
    }
    if (completedLevelIds.has(level.id)) {
      return 'completed';
    }
    return idx === 0 || isPrevCompleted ? 'current' : 'unlocked';
  }

  if (completedLevelIds.has(level.id)) {
    return 'completed';
  }
  if (idx === 0 || isPrevCompleted) {
    return 'current';
  }
  return 'sequence_locked';
}

export function getPinnedDueModules(
  isSchoolLinked: boolean,
  dueAssignments: DueAssignment[],
): DueAssignment[] {
  if (!isSchoolLinked) return [];
  const uncompletedLatest = dueAssignments.filter(
    (a) => !a.isCompleted && a.isLatestRelease,
  );
  if (uncompletedLatest.length > 0) return uncompletedLatest;
  const uncompletedAny = dueAssignments.filter((a) => !a.isCompleted);
  if (uncompletedAny.length > 0) return uncompletedAny.slice(0, 2);
  return dueAssignments.filter((a) => a.isLatestRelease).slice(0, 2);
}

export function getNextDueLevelAfterCurrent(
  activeLevel: CurriculumLevel | null,
  isSchoolLinked: boolean,
  dueAssignments: DueAssignment[],
): CurriculumLevel | null {
  if (!activeLevel) return null;
  if (isSchoolLinked) {
    const nextDue = dueAssignments.find(
      (a) => a.level.id !== activeLevel.id && !a.isCompleted,
    );
    return nextDue ? nextDue.level : null;
  }
  const currIdx = MIDDLE_SCHOOL_LEVELS.findIndex((l) => l.id === activeLevel.id);
  if (currIdx >= 0 && currIdx + 1 < MIDDLE_SCHOOL_LEVELS.length) {
    return MIDDLE_SCHOOL_LEVELS[currIdx + 1];
  }
  return null;
}
