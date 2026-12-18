import { AESOP_FABLES } from './aesopFablesData';
import {
  GCSE_DIFFICULTY_META,
  GCSE_EXAM_TASKS,
  GCSE_PRONOUNS,
  GCSE_THEMES,
  GCSE_VERBS,
  GCSE_VERB_TENSES,
  GCSE_VOCABULARY,
} from './gcseCurriculum';
import {
  MS_ARTICLES_ITEMS,
  MS_DIALOGUE_ITEMS,
  MS_SENTENCE_ITEMS,
} from './middleSchoolCurriculum';
import type { AesopFable, VocabularyWord } from './types';
import {
  buildAlphabetAudits,
  buildIslandQuestAudits,
  buildUsageIndex,
  buildVocabAudits,
} from './audit/auditPrimary';
import {
  buildDialogueAudits,
  buildGcseVocabAudits,
  buildStoryAudits,
  buildVillageAudits,
} from './audit/auditStoriesAndSecondary';
import {
  SCORING_AND_VALIDATION_RULES,
  type AuditFlag,
  type ContentAuditSnapshot,
} from './audit/types';

export {
  SCORING_AND_VALIDATION_RULES,
  type AlphabetAuditItem,
  type AuditFlag,
  type AuditSeverity,
  type ContentAuditSnapshot,
  type IslandQuestStepAudit,
  type ScoringRuleAudit,
  type StoryAuditItem,
  type VillageAuditItem,
  type VocabAuditItem,
} from './audit/types';

export function buildContentAuditSnapshot(params?: {
  cloudVocabularyWords?: readonly VocabularyWord[];
  cloudFables?: readonly AesopFable[];
}): ContentAuditSnapshot {
  const cloudVocab = params?.cloudVocabularyWords ?? [];
  const fables =
    params?.cloudFables && params.cloudFables.length > 0
      ? params.cloudFables
      : AESOP_FABLES;

  const usageIndex = buildUsageIndex(fables);
  const vocab = buildVocabAudits(cloudVocab, usageIndex);
  const islandQuestSteps = buildIslandQuestAudits();
  const alphabet = buildAlphabetAudits(vocab);
  const stories = buildStoryAudits(fables);
  const villageItems = buildVillageAudits(vocab);
  const dialogues = buildDialogueAudits();
  const gcseVocabulary = buildGcseVocabAudits();

  const allFlags: AuditFlag[] = [
    ...vocab.flatMap((v) => v.flags),
    ...islandQuestSteps.flatMap((s) => s.flags),
    ...alphabet.flatMap((a) => a.flags),
    ...stories.flatMap((s) => s.flags),
    ...villageItems.flatMap((v) => v.flags),
    ...dialogues.flatMap((d) => d.flags),
    ...gcseVocabulary.flatMap((g) => g.flags),
  ];

  const totalGcseExamItems = Object.values(GCSE_EXAM_TASKS).reduce(
    (acc, pack) => acc + pack.readingPassages.length + pack.translationTasks.length,
    0,
  );

  return {
    vocab,
    islandQuestSteps,
    alphabet,
    stories,
    villageItems,
    middleSchool: {
      articles: MS_ARTICLES_ITEMS,
      sentences: MS_SENTENCE_ITEMS,
      dialogues,
    },
    gcse: {
      themes: GCSE_THEMES,
      difficultyMeta: GCSE_DIFFICULTY_META,
      pronouns: GCSE_PRONOUNS,
      verbTenses: GCSE_VERB_TENSES,
      vocabulary: gcseVocabulary,
      verbs: GCSE_VERBS,
      examPacks: GCSE_EXAM_TASKS,
    },
    scoringRules: SCORING_AND_VALIDATION_RULES,
    summary: {
      totalVocab: vocab.length,
      vocabWithImages: vocab.filter((v) => Boolean(v.imageUrl)).length,
      vocabMissingImages: vocab.filter((v) => !v.imageUrl).length,
      vocabSharedImages: vocab.filter((v) => v.sharedImageWithIds.length > 0).length,
      vocabDbDrift: vocab.filter((v) =>
        v.flags.some((f) => f.code === 'db_code_drift'),
      ).length,
      totalFlags: allFlags.length,
      totalErrorFlags: allFlags.filter((f) => f.severity === 'error').length,
      totalWarningFlags: allFlags.filter((f) => f.severity === 'warning').length,
      totalStories: stories.length,
      totalAlphabetLetters: alphabet.length,
      totalIslandSteps: islandQuestSteps.length,
      totalMiddleSchoolItems:
        MS_ARTICLES_ITEMS.length + MS_SENTENCE_ITEMS.length + MS_DIALOGUE_ITEMS.length,
      totalGcseItems: GCSE_VOCABULARY.length + GCSE_VERBS.length + totalGcseExamItems,
      totalVillageItems: villageItems.length,
    },
  };
}
