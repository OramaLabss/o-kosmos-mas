import type {
  GCSE_DIFFICULTY_META,
  GCSE_EXAM_TASKS,
  GCSE_PRONOUNS,
  GCSE_THEMES,
  GCSE_VERBS,
  GCSE_VERB_TENSES,
  GCSE_VOCABULARY,
} from '../gcseCurriculum';
import type { GreekAudioId } from '../greekAudioCatalog';
import type {
  MS_ARTICLES_ITEMS,
  MS_DIALOGUE_ITEMS,
  MS_SENTENCE_ITEMS,
} from '../middleSchoolCurriculum';

export type AuditSeverity = 'warning' | 'info' | 'error';

export interface AuditFlag {
  code:
    | 'shared_image'
    | 'missing_image'
    | 'missing_audio'
    | 'db_code_drift'
    | 'invalid_answer_count'
    | 'duplicate_option'
    | 'letter_mismatch'
    | 'duplicate_theme_translation'
    | 'missing_hotspot_word';
  severity: AuditSeverity;
  message: string;
}

export interface VocabAuditItem {
  id: string;
  wordEl: string;
  wordEn: string;
  phonetic: string;
  category: string;
  themeLabels: string[];
  imageUrl: string | null;
  fallbackImageUrl: string | null;
  emoji: string;
  audioId: GreekAudioId | null;
  audioUrlEl: string;
  normalizedTiles: string[];
  usedIn: string[];
  sharedImageWithIds: string[];
  source: 'cloud_and_code' | 'code_only' | 'cloud_only';
  flags: AuditFlag[];
}

export interface IslandQuestStepAudit {
  levelId: string;
  themeKey: string;
  stepId: string;
  promptEl: string;
  promptEn: string;
  hintEl: string;
  hintEn: string;
  audioId: GreekAudioId;
  options: Array<{
    el: string;
    en: string;
    emoji: string;
    wordId?: GreekAudioId;
    isCorrect: boolean;
  }>;
  flags: AuditFlag[];
}

export interface AlphabetAuditItem {
  id: string;
  index: number;
  upper: string;
  lower: string;
  nameEl: string;
  nameEn: string;
  phoneticHint: string;
  audioPath: string;
  guideStrokes: Array<Array<{ x: number; y: number }>>;
  targetWords: Array<{
    wordEl: string;
    wordEn: string;
    emoji: string;
    audioId?: GreekAudioId;
    imageUrl: string | null;
  }>;
  distractorWords: Array<{
    wordEl: string;
    wordEn: string;
    emoji: string;
    audioId?: GreekAudioId;
    imageUrl: string | null;
  }>;
  spotInWords: Array<{
    wordEl: string;
    wordEn: string;
    emoji: string;
  }>;
  flags: AuditFlag[];
}

export interface StoryAuditItem {
  id: string;
  titleEl: string;
  titleEn: string;
  imageSrc: string;
  durationLabel: string;
  moralEl: string;
  moralEn: string;
  featuredWordIds: GreekAudioId[];
  hotspots: Array<{
    id: string;
    wordId: GreekAudioId;
    wordEl: string;
    wordEn: string;
    xPct: number;
    yPct: number;
  }>;
  nodes: Array<{
    nodeKey: string;
    chapterNumber: number;
    chapterTitleEl?: string;
    chapterTitleEn?: string;
    textEl: string;
    textEn: string;
    promptEl?: string;
    promptEn?: string;
    imageSrc?: string;
    audioId: GreekAudioId;
    readPromptWordId?: GreekAudioId;
    choices: Array<{
      id: string;
      labelEl: string;
      labelEn: string;
      nextNodeKey: string;
    }>;
  }>;
  flags: AuditFlag[];
}

export interface VillageAuditItem {
  wordId: GreekAudioId;
  wordEl: string;
  wordEn: string;
  zoneId: string;
  zoneLabelEn: string;
  zoneLabelEl: string;
  emoji: string;
  imageUrl: string | null;
  hintEl: string;
  hintEn: string;
  flags: AuditFlag[];
}

export interface ScoringRuleAudit {
  id: string;
  gameArea: string;
  ruleName: string;
  sourceFile: string;
  howAnswersAreValidated: string;
  scoringThresholds: string;
  notes: string;
}

export interface ContentAuditSnapshot {
  vocab: VocabAuditItem[];
  islandQuestSteps: IslandQuestStepAudit[];
  alphabet: AlphabetAuditItem[];
  stories: StoryAuditItem[];
  villageItems: VillageAuditItem[];
  middleSchool: {
    articles: typeof MS_ARTICLES_ITEMS;
    sentences: typeof MS_SENTENCE_ITEMS;
    dialogues: Array<(typeof MS_DIALOGUE_ITEMS)[number] & { flags: AuditFlag[] }>;
  };
  gcse: {
    themes: typeof GCSE_THEMES;
    difficultyMeta: typeof GCSE_DIFFICULTY_META;
    pronouns: typeof GCSE_PRONOUNS;
    verbTenses: typeof GCSE_VERB_TENSES;
    vocabulary: Array<(typeof GCSE_VOCABULARY)[number] & { flags: AuditFlag[] }>;
    verbs: typeof GCSE_VERBS;
    examPacks: typeof GCSE_EXAM_TASKS;
  };
  scoringRules: ScoringRuleAudit[];
  summary: {
    totalVocab: number;
    vocabWithImages: number;
    vocabMissingImages: number;
    vocabSharedImages: number;
    vocabDbDrift: number;
    totalFlags: number;
    totalErrorFlags: number;
    totalWarningFlags: number;
    totalStories: number;
    totalAlphabetLetters: number;
    totalIslandSteps: number;
    totalMiddleSchoolItems: number;
    totalGcseItems: number;
    totalVillageItems: number;
  };
}

export const SCORING_AND_VALIDATION_RULES: ScoringRuleAudit[] = [
  {
    id: 'mini-listen-match',
    gameArea: 'Mini-Games — Listen & Match',
    ruleName: 'Exact Vocabulary ID Match',
    sourceFile: 'src/core/miniGamesEngine.ts',
    howAnswersAreValidated:
      'Plays target Greek audio and presents 4 choices (1 target + 3 shuffled distractors from the active pool). Selection is validated by exact `VocabularyWord.id` equality.',
    scoringThresholds: 'Tracks first-try accuracy across 5 rounds (configurable).',
    notes:
      'If two words share the same image in `WORD_IMAGE_MAP`, children may see identical artwork for the target and a distractor.',
  },
  {
    id: 'mini-letter-builder',
    gameArea: 'Mini-Games — Greek Letter Builder',
    ruleName: 'Normalized Lowercase Greek Tile Match',
    sourceFile: 'src/core/miniGamesEngine.ts',
    howAnswersAreValidated:
      '`normalizeGreekLetters()` strips NFD accents/tonos/dialytika, lowercases, keeps only `α–ω` and final sigma `ς` (normalizing trailing `σ → ς`). Child taps letter tiles in exact normalized order.',
    scoringThresholds: 'Each round requires exact normalized letter sequence match.',
    notes:
      'Words with spaces or punctuation have non-Greek characters stripped before generating tiles (e.g. «Γεια σου» → `γ ε ι α σ ο υ`).',
  },
  {
    id: 'mini-agora-memory',
    gameArea: 'Mini-Games — Agora Memory Pairs',
    ruleName: 'Pair Match by Word ID',
    sourceFile: 'src/core/miniGamesEngine.ts',
    howAnswersAreValidated:
      'Matches a Greek word card (`greek`) with its visual/English pair card (`visual`) sharing the same `wordId`.',
    scoringThresholds: 'Completed when all pairs are matched; tracks move count.',
    notes:
      'Visual cards render `imageUrl` when present and fall back to emoji. Shared images can make pairs visually ambiguous.',
  },
  {
    id: 'alphabet-tracing',
    gameArea: 'Alphabet — Guided Tracing & Freehand Canvas',
    ruleName: 'Bidirectional Chamfer Distance & Coverage/Precision',
    sourceFile: 'src/core/letterStrokeAnalyzer.ts',
    howAnswersAreValidated:
      'Guided trace resamples guide strokes and drawn strokes, computing coverage (how much of the template was traced) and precision (how close drawn points stay to the guide). Freehand mode uses scale- & position-invariant bounding-box normalization and rejects tiny dots (`drawnLen < 0.22`) or messy scribbles (`> 3.0×` template length).',
    scoringThresholds:
      'Guided pass requires sufficient coverage & precision; score ≥ 90 yields «Τέλειο!», lower pass yields «Μπράβο!», coverage < 0.72 with precision ≥ 0.72 prompts to finish the whole letter.',
    notes:
      'All 24 letter `guideStrokes` are defined in normalized 0..1 coordinates in `greekAlphabetCurriculum.ts`.',
  },
  {
    id: 'middle-school-hub',
    gameArea: 'Middle School — Articles, Sentences & Dialogues',
    ruleName: 'Exact Article / Exact Token Order / Single Correct Option',
    sourceFile: 'src/features/middle-school/MiddleSchoolHubScreen.tsx',
    howAnswersAreValidated:
      'Articles checks exact `ο | η | το` match. Sentences checks exact ordered Greek token array (`tokensEl`). Dialogues checks `option.correct === true`.',
    scoringThresholds:
      'First-try accuracy ratio (`correctFirstTry / total`) determines 1–3 stars.',
    notes:
      'Sentence builder requires exact token order; alternative valid Greek word orders are not currently accepted unless listed.',
  },
  {
    id: 'gcse-hub',
    gameArea: 'GCSE — Vocab, Verb Conjugation & Exam Practice',
    ruleName: 'Exact String Match / Exact Conjugation / True-False-NM / Ordered Tokens',
    sourceFile: 'src/features/gcse/GcseHubScreen.tsx',
    howAnswersAreValidated:
      'Vocab MCQ compares selected string against exact `item.english` or `item.greek`. Verb drill compares against exact `verb.conjugations[tense][pronoun]`. Reading checks `true | false | not_mentioned`. Translation checks exact `correctTokens` order.',
    scoringThresholds:
      'Accuracy percentage (`Math.round(correctCount / totalCount * 100)`) maps to 1–3 stars via `scoreToStars()`.',
    notes:
      'Duplicate English or Greek translations within the same GCSE theme can create ambiguous MCQ distractors.',
  },
];
