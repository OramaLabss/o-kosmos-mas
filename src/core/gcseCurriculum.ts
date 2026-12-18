import type {
  GcseDifficulty,
  GcseExamLevelPack,
  GcseLevelId,
  GcseTheme,
  GcseThemeLevelId,
  GcseVerbTenseMeta,
  GcseVocabItem,
} from './data/gcse/types';
import { GCSE_DIFFICULTY_META, GCSE_DIFFICULTY_ORDER, GCSE_THEMES } from './data/gcse/themes';
import { GCSE_VOCABULARY } from './data/gcse/vocabulary';
import { GCSE_PRONOUNS, GCSE_VERBS, GCSE_VERB_TENSES } from './data/gcse/verbs';
import { GCSE_EXAM_TASKS } from './data/gcse/examTasks';

export type {
  GcseDifficulty,
  GcseDifficultyMeta,
  GcseExamLevelId,
  GcseExamLevelPack,
  GcseLevelId,
  GcsePronoun,
  GcsePronounKey,
  GcseReadingPassage,
  GcseReadingStatement,
  GcseTheme,
  GcseThemeId,
  GcseThemeLevelId,
  GcseTranslationTask,
  GcseVerbEntry,
  GcseVerbLevelId,
  GcseVerbTense,
  GcseVerbTenseMeta,
  GcseVocabItem,
  ReadingVerdict,
} from './data/gcse/types';

export {
  GCSE_DIFFICULTY_META,
  GCSE_DIFFICULTY_ORDER,
  GCSE_EXAM_TASKS,
  GCSE_PRONOUNS,
  GCSE_THEMES,
  GCSE_VERBS,
  GCSE_VERB_TENSES,
  GCSE_VOCABULARY,
};

export const GCSE_ALL_LEVEL_IDS: GcseLevelId[] = [
  'gcse-theme-1',
  'gcse-theme-2',
  'gcse-theme-3',
  'gcse-theme-4',
  'gcse-theme-5',
  'gcse-verbs-present',
  'gcse-verbs-past',
  'gcse-verbs-future',
  'gcse-exam-foundation',
  'gcse-exam-higher',
];

export function getGcseThemeByLevelId(levelId: string): GcseTheme | undefined {
  return GCSE_THEMES.find((t) => t.levelId === levelId);
}

export function getGcseVocabForTheme(
  levelId: GcseThemeLevelId,
  difficulty?: GcseDifficulty | 'all',
): GcseVocabItem[] {
  return GCSE_VOCABULARY.filter(
    (item) =>
      item.levelId === levelId &&
      (!difficulty || difficulty === 'all' || item.difficulty === difficulty),
  );
}

export function getGcseVerbTenseByLevelId(levelId: string): GcseVerbTenseMeta | undefined {
  return GCSE_VERB_TENSES.find((t) => t.levelId === levelId);
}

export function getGcseExamPackByLevelId(levelId: string): GcseExamLevelPack | undefined {
  if (levelId === 'gcse-exam-foundation' || levelId === 'gcse-exam-higher') {
    return GCSE_EXAM_TASKS[levelId];
  }
  return undefined;
}

export function estimateGcseBand(accuracyPct: number, isHigher = false): {
  gradeLabel: string;
  feedbackEl: string;
  feedbackEn: string;
} {
  if (accuracyPct >= 90) {
    return {
      gradeLabel: isHigher ? 'Grade 8–9' : 'Grade 5 / 8–9',
      feedbackEl: 'Εξαιρετική επίδοση! Επίπεδο Άριστα.',
      feedbackEn: 'Outstanding accuracy — top-band GCSE command.',
    };
  }
  if (accuracyPct >= 75) {
    return {
      gradeLabel: isHigher ? 'Grade 6–7' : 'Grade 4–5',
      feedbackEl: 'Πολύ καλή δουλειά! Σταθερή γνώση της ύλης.',
      feedbackEn: 'Strong command — solid Upper Foundation / Higher level.',
    };
  }
  if (accuracyPct >= 55) {
    return {
      gradeLabel: 'Grade 4–5',
      feedbackEl: 'Καλή προσπάθεια! Λίγη επανάληψη θα ανεβάσει τον βαθμό σου.',
      feedbackEn: 'Solid progress — a quick review will push you into the top bands.',
    };
  }
  return {
    gradeLabel: 'Grade 2–3',
    feedbackEl: 'Συνέχισε την εξάσκηση με τις κάρτες μελέτης!',
    feedbackEn: 'Keep practising with the study flashcards and reference table!',
  };
}

