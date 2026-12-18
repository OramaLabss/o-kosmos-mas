export type GcseDifficulty = 'basic' | 'intermediate' | 'advanced' | 'extra';

export type GcseThemeId = 'theme-1' | 'theme-2' | 'theme-3' | 'theme-4' | 'theme-5';

export type GcseThemeLevelId =
  | 'gcse-theme-1'
  | 'gcse-theme-2'
  | 'gcse-theme-3'
  | 'gcse-theme-4'
  | 'gcse-theme-5';

export type GcseVerbTense = 'present' | 'past' | 'future';

export type GcseVerbLevelId = 'gcse-verbs-present' | 'gcse-verbs-past' | 'gcse-verbs-future';

export type GcseExamLevelId = 'gcse-exam-foundation' | 'gcse-exam-higher';

export type GcseLevelId = GcseThemeLevelId | GcseVerbLevelId | GcseExamLevelId;

export type GcsePronounKey = 'ego' | 'esy' | 'aftos' | 'emeis' | 'eseis' | 'aftoi';

export interface GcseDifficultyMeta {
  id: GcseDifficulty;
  labelEl: string;
  labelEn: string;
  examTier: string;
  gradeBand: string;
  shortBand: string;
  colorClass: string;
  activeClass: string;
}


export interface GcseTheme {
  id: GcseThemeId;
  levelId: GcseThemeLevelId;
  themeNumber: 1 | 2 | 3 | 4 | 5;
  titleEn: string;
  titleEl: string;
  subtopicsEn: string;
  subtopicsEl: string;
}


export interface GcseVocabItem {
  id: string;
  themeId: GcseThemeId;
  levelId: GcseThemeLevelId;
  difficulty: GcseDifficulty;
  greek: string;
  english: string;
  exampleEl: string;
  exampleEn: string;
}


export interface GcsePronoun {
  key: GcsePronounKey;
  greek: string;
  english: string;
}


export interface GcseVerbTenseMeta {
  tense: GcseVerbTense;
  levelId: GcseVerbLevelId;
  titleEl: string;
  titleEn: string;
  subtitleEl: string;
  subtitleEn: string;
}


export interface GcseVerbEntry {
  id: string;
  greek: string;
  english: string;
  grammarTipEl: string;
  grammarTipEn: string;
  conjugations: Record<GcseVerbTense, Record<GcsePronounKey, string>>;
}


export type ReadingVerdict = 'true' | 'false' | 'not_mentioned';

export interface GcseReadingStatement {
  id: string;
  statementEn: string;
  statementEl: string;
  answer: ReadingVerdict;
  explanationEn: string;
  explanationEl: string;
}

export interface GcseReadingPassage {
  id: string;
  themeId: GcseThemeId;
  titleEn: string;
  titleEl: string;
  passageEl: string;
  statements: GcseReadingStatement[];
}

export interface GcseTranslationTask {
  id: string;
  themeId: GcseThemeId;
  englishPrompt: string;
  expectedGreek: string;
  correctTokens: string[];
  distractorTokens: string[];
  grammarHintEn: string;
  grammarHintEl: string;
}

export interface GcseExamLevelPack {
  levelId: GcseExamLevelId;
  tierLabelEn: string;
  tierLabelEl: string;
  gradeBand: string;
  paperRef: string;
  readingPassages: GcseReadingPassage[];
  translationTasks: GcseTranslationTask[];
}

