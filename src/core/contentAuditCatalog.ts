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
import { GREEK_ALPHABET_CURRICULUM } from './greekAlphabetCurriculum';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from './greekAudioCatalog';
import { ISLAND_QUESTS, VOCAB_THEMES, WORD_EMOJI_MAP } from './islandQuests';
import {
  MS_ARTICLES_ITEMS,
  MS_DIALOGUE_ITEMS,
  MS_SENTENCE_ITEMS,
} from './middleSchoolCurriculum';
import {
  DEFAULT_VOCABULARY_WORDS,
  WORD_IMAGE_MAP,
  normalizeGreekLetters,
} from './miniGamesEngine';
import type { AesopFable, VocabularyWord } from './types';
import { VILLAGE_DISCOVERY_ITEMS, VILLAGE_ZONES } from './villageScavengerHunt';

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
    ruleName: 'Normalized Uppercase Greek Tile Match',
    sourceFile: 'src/core/miniGamesEngine.ts',
    howAnswersAreValidated:
      '`normalizeGreekLetters()` strips NFD accents/tonos/dialytika, converts final sigma `ς → σ`, uppercases, and keeps only `Α–Ω`. Child taps letter tiles in exact normalized order.',
    scoringThresholds: 'Each round requires exact normalized letter sequence match.',
    notes:
      'Words with spaces or punctuation have non-Greek characters stripped before generating tiles (e.g. «Γεια σου» → `Γ Ε Ι Α Σ Ο Υ`).',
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

function buildUsageIndex(fables: readonly AesopFable[]): Map<string, Set<string>> {
  const usage = new Map<string, Set<string>>();
  const add = (id: string | undefined, label: string) => {
    if (!id) return;
    let set = usage.get(id);
    if (!set) {
      set = new Set<string>();
      usage.set(id, set);
    }
    set.add(label);
  };

  for (const w of DEFAULT_VOCABULARY_WORDS) {
    add(w.id, 'Mini-Games');
  }

  for (const quest of Object.values(ISLAND_QUESTS)) {
    for (const wid of quest.wordIds) {
      add(wid, `Island (${quest.levelId})`);
    }
    for (const step of quest.steps) {
      add(step.audioId, `Island (${quest.levelId})`);
      for (const opt of step.options) {
        add(opt.wordId, `Island (${quest.levelId})`);
      }
    }
  }

  for (const letter of GREEK_ALPHABET_CURRICULUM) {
    for (const tw of letter.targetWords) {
      add(tw.audioId, `Alphabet (${letter.upper})`);
    }
    for (const dw of letter.distractorWords) {
      add(dw.audioId, `Alphabet (${letter.upper})`);
    }
  }

  for (const fable of fables) {
    for (const wid of fable.featuredWordIds ?? []) {
      add(wid, `Story (${fable.title})`);
    }
    for (const hs of fable.hotspots ?? []) {
      add(hs.wordId, `Story Hotspot (${fable.title})`);
    }
  }

  for (const item of VILLAGE_DISCOVERY_ITEMS) {
    add(item.wordId, `Village (${item.zoneId})`);
  }

  return usage;
}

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

  // Build theme lookup for each wordId
  const themesByWord = new Map<string, string[]>();
  for (const theme of VOCAB_THEMES) {
    if (theme.key === 'all' || !theme.wordIds) continue;
    for (const wid of theme.wordIds) {
      const list = themesByWord.get(wid) ?? [];
      list.push(theme.labelEn);
      themesByWord.set(wid, list);
    }
  }

  const codeVocabMap = new Map(DEFAULT_VOCABULARY_WORDS.map((w) => [w.id, w]));
  const cloudVocabMap = new Map(cloudVocab.map((w) => [w.id, w]));
  const allWordIds = Array.from(
    new Set([...codeVocabMap.keys(), ...cloudVocabMap.keys()]),
  ).sort();

  // First pass: resolve effective imageUrl so we can detect shared images across words
  const imageOwners = new Map<string, string[]>();
  const resolvedRows = allWordIds.map((id) => {
    const codeWord = codeVocabMap.get(id);
    const cloudWord = cloudVocabMap.get(id);
    const active = cloudWord ?? codeWord!;
    const fallbackImageUrl =
      WORD_IMAGE_MAP[id as GreekAudioId] ?? codeWord?.imageUrl ?? null;
    const effectiveImageUrl = active.imageUrl ?? fallbackImageUrl ?? null;

    if (effectiveImageUrl) {
      const owners = imageOwners.get(effectiveImageUrl) ?? [];
      owners.push(id);
      imageOwners.set(effectiveImageUrl, owners);
    }

    return {
      id,
      codeWord,
      cloudWord,
      active,
      fallbackImageUrl,
      effectiveImageUrl,
    };
  });

  const vocab: VocabAuditItem[] = resolvedRows.map(
    ({ id, codeWord, cloudWord, active, fallbackImageUrl, effectiveImageUrl }) => {
      const flags: AuditFlag[] = [];
      const audioEntry = GREEK_AUDIO_CATALOG[id as GreekAudioId];

      const sharedWith = effectiveImageUrl
        ? (imageOwners.get(effectiveImageUrl) ?? []).filter((other) => other !== id)
        : [];

      if (!effectiveImageUrl) {
        flags.push({
          code: 'missing_image',
          severity: 'info',
          message: 'No dedicated image linked (uses emoji fallback).',
        });
      } else if (sharedWith.length > 0) {
        flags.push({
          code: 'shared_image',
          severity: 'warning',
          message: `Image "${effectiveImageUrl}" is shared with: ${sharedWith.join(', ')}.`,
        });
      }

      if (!audioEntry || !active.audioUrlEl) {
        flags.push({
          code: 'missing_audio',
          severity: 'error',
          message: 'Missing Greek audio catalog entry or audio URL.',
        });
      }

      if (cloudWord && codeWord) {
        const diffs: string[] = [];
        if (cloudWord.wordEl !== codeWord.wordEl) {
          diffs.push(`wordEl ("${cloudWord.wordEl}" vs "${codeWord.wordEl}")`);
        }
        if (cloudWord.wordEn !== codeWord.wordEn) {
          diffs.push(`wordEn ("${cloudWord.wordEn}" vs "${codeWord.wordEn}")`);
        }
        if ((cloudWord.imageUrl ?? null) !== (codeWord.imageUrl ?? null)) {
          diffs.push(
            `imageUrl ("${cloudWord.imageUrl ?? 'null'}" vs "${codeWord.imageUrl ?? 'null'}")`,
          );
        }
        if (diffs.length > 0) {
          flags.push({
            code: 'db_code_drift',
            severity: 'warning',
            message: `Supabase row differs from code fallback: ${diffs.join('; ')}.`,
          });
        }
      }

      const source: VocabAuditItem['source'] =
        cloudWord && codeWord
          ? 'cloud_and_code'
          : cloudWord
            ? 'cloud_only'
            : 'code_only';

      return {
        id,
        wordEl: active.wordEl,
        wordEn: active.wordEn,
        phonetic: active.phonetic ?? '',
        category: active.category,
        themeLabels: themesByWord.get(id) ?? [],
        imageUrl: effectiveImageUrl,
        fallbackImageUrl,
        emoji: WORD_EMOJI_MAP[id as GreekAudioId] ?? '✨',
        audioId: audioEntry ? (id as GreekAudioId) : null,
        audioUrlEl: active.audioUrlEl,
        normalizedTiles: Array.from(normalizeGreekLetters(active.wordEl)),
        usedIn: Array.from(usageIndex.get(id) ?? []),
        sharedImageWithIds: sharedWith,
        source,
        flags,
      };
    },
  );

  const vocabById = new Map(vocab.map((v) => [v.id, v]));

  // Island Quests audit
  const islandQuestSteps: IslandQuestStepAudit[] = [];
  for (const quest of Object.values(ISLAND_QUESTS)) {
    for (const step of quest.steps) {
      const flags: AuditFlag[] = [];
      const correctCount = step.options.filter((o) => o.isCorrect).length;
      if (correctCount !== 1) {
        flags.push({
          code: 'invalid_answer_count',
          severity: 'error',
          message: `Expected exactly 1 correct option, found ${correctCount}.`,
        });
      }
      const seenEl = new Set<string>();
      for (const opt of step.options) {
        const key = opt.el.trim().toLowerCase();
        if (seenEl.has(key)) {
          flags.push({
            code: 'duplicate_option',
            severity: 'error',
            message: `Duplicate option "${opt.el}" in step ${step.id}.`,
          });
        }
        seenEl.add(key);
      }
      if (!GREEK_AUDIO_CATALOG[step.audioId]) {
        flags.push({
          code: 'missing_audio',
          severity: 'error',
          message: `Audio ID "${step.audioId}" not found in catalog.`,
        });
      }
      islandQuestSteps.push({
        levelId: quest.levelId,
        themeKey: quest.themeKey,
        stepId: step.id,
        promptEl: step.promptEl,
        promptEn: step.promptEn,
        hintEl: step.hintEl,
        hintEn: step.hintEn,
        audioId: step.audioId,
        options: step.options,
        flags,
      });
    }
  }

  // Alphabet audit
  const alphabet: AlphabetAuditItem[] = GREEK_ALPHABET_CURRICULUM.map((letter) => {
    const flags: AuditFlag[] = [];
    const targetUpper = normalizeGreekLetters(letter.upper);

    for (const tw of letter.targetWords) {
      const norm = normalizeGreekLetters(tw.wordEl);
      if (!norm.startsWith(targetUpper)) {
        flags.push({
          code: 'letter_mismatch',
          severity: 'error',
          message: `Target word "${tw.wordEl}" does not start with ${letter.upper}.`,
        });
      }
      if (tw.audioId && !GREEK_AUDIO_CATALOG[tw.audioId]) {
        flags.push({
          code: 'missing_audio',
          severity: 'error',
          message: `Target word "${tw.wordEl}" references missing audio "${tw.audioId}".`,
        });
      }
    }

    for (const dw of letter.distractorWords) {
      const norm = normalizeGreekLetters(dw.wordEl);
      if (norm.startsWith(targetUpper)) {
        flags.push({
          code: 'letter_mismatch',
          severity: 'error',
          message: `Distractor word "${dw.wordEl}" starts with ${letter.upper} (should be a distractor).`,
        });
      }
    }

    for (const sw of letter.spotInWords) {
      const norm = normalizeGreekLetters(sw.wordEl);
      if (!norm.includes(targetUpper)) {
        flags.push({
          code: 'letter_mismatch',
          severity: 'error',
          message: `Spot-in-word "${sw.wordEl}" does not contain ${letter.upper}.`,
        });
      }
    }

    return {
      id: letter.id,
      index: letter.index,
      upper: letter.upper,
      lower: letter.lower,
      nameEl: letter.nameEl,
      nameEn: letter.nameEn,
      phoneticHint: letter.phoneticHint,
      audioPath: letter.audioPath,
      guideStrokes: letter.guideStrokes,
      targetWords: letter.targetWords.map((w) => ({
        ...w,
        imageUrl: w.audioId ? (vocabById.get(w.audioId)?.imageUrl ?? null) : null,
      })),
      distractorWords: letter.distractorWords.map((w) => ({
        ...w,
        imageUrl: w.audioId ? (vocabById.get(w.audioId)?.imageUrl ?? null) : null,
      })),
      spotInWords: letter.spotInWords,
      flags,
    };
  });

  // Stories & Hotspots audit
  const codeFableById = new Map(AESOP_FABLES.map((f) => [f.id, f]));
  const stories: StoryAuditItem[] = fables.map((fable) => {
    const flags: AuditFlag[] = [];
    const codeFable = codeFableById.get(fable.id);

    if (codeFable && fable !== codeFable) {
      if (fable.titleEl !== codeFable.titleEl || fable.title !== codeFable.title) {
        flags.push({
          code: 'db_code_drift',
          severity: 'warning',
          message: `Story title differs from local fallback ("${fable.title}" vs "${codeFable.title}").`,
        });
      }
      if (fable.imageSrc !== codeFable.imageSrc) {
        flags.push({
          code: 'db_code_drift',
          severity: 'warning',
          message: `Cover image differs from local fallback ("${fable.imageSrc}" vs "${codeFable.imageSrc}").`,
        });
      }
    }

    const hotspots = (fable.hotspots ?? []).map((hs) => {
      const entry = GREEK_AUDIO_CATALOG[hs.wordId];
      if (!entry) {
        flags.push({
          code: 'missing_hotspot_word',
          severity: 'error',
          message: `Hotspot "${hs.id}" links to unknown wordId "${hs.wordId}".`,
        });
      }
      return {
        id: hs.id,
        wordId: hs.wordId,
        wordEl: entry?.el ?? hs.wordId,
        wordEn: entry?.en ?? 'Unknown',
        xPct: hs.xPct,
        yPct: hs.yPct,
      };
    });

    const nodes = Object.values(fable.nodes ?? {})
      .sort((a, b) => a.sortOrder - b.sortOrder)
      .map((n) => ({
        nodeKey: n.nodeKey,
        chapterNumber: n.chapterNumber,
        chapterTitleEl: n.chapterTitleEl,
        chapterTitleEn: n.chapterTitleEn,
        textEl: n.textEl,
        textEn: n.textEn,
        promptEl: n.promptEl,
        promptEn: n.promptEn,
        imageSrc: n.imageSrc,
        audioId: n.audioId,
        readPromptWordId: n.readPromptWordId,
        choices: (n.choices ?? []).map((c) => ({
          id: c.id,
          labelEl: c.labelEl,
          labelEn: c.label,
          nextNodeKey: c.nextNodeKey,
        })),
      }));

    return {
      id: fable.id,
      titleEl: fable.titleEl,
      titleEn: fable.title,
      imageSrc: fable.imageSrc,
      durationLabel: fable.durationLabel,
      moralEl: fable.moralEl,
      moralEn: fable.moral,
      featuredWordIds: fable.featuredWordIds ?? [],
      hotspots,
      nodes,
      flags,
    };
  });

  // Village Scavenger Hunt audit
  const zoneById = new Map(VILLAGE_ZONES.map((z) => [z.id, z]));
  const villageItems: VillageAuditItem[] = VILLAGE_DISCOVERY_ITEMS.map((item) => {
    const flags: AuditFlag[] = [];
    const audioEntry = GREEK_AUDIO_CATALOG[item.wordId];
    const vocabItem = vocabById.get(item.wordId);
    const zone = zoneById.get(item.zoneId);

    if (!audioEntry) {
      flags.push({
        code: 'missing_audio',
        severity: 'error',
        message: `Discovery word "${item.wordId}" missing from Greek audio catalog.`,
      });
    }

    return {
      wordId: item.wordId,
      wordEl: audioEntry?.el ?? item.wordId,
      wordEn: audioEntry?.en ?? 'Unknown',
      zoneId: item.zoneId,
      zoneLabelEn: zone?.labelEn ?? item.zoneId,
      zoneLabelEl: zone?.labelEl ?? item.zoneId,
      emoji: item.emoji,
      imageUrl: vocabItem?.imageUrl ?? null,
      hintEl: item.hintEl,
      hintEn: item.hintEn,
      flags,
    };
  });

  // Middle School dialogues check
  const dialogues = MS_DIALOGUE_ITEMS.map((d) => {
    const flags: AuditFlag[] = [];
    const correctCount = d.options.filter((o) => o.correct).length;
    if (correctCount !== 1) {
      flags.push({
        code: 'invalid_answer_count',
        severity: 'error',
        message: `Expected 1 correct dialogue option, found ${correctCount}.`,
      });
    }
    return { ...d, flags };
  });

  // GCSE vocabulary duplicate translation check within the same theme
  const themeGreekCounts = new Map<string, number>();
  const themeEnglishCounts = new Map<string, number>();
  for (const item of GCSE_VOCABULARY) {
    const gkKey = `${item.themeId}::${item.greek.trim().toLowerCase()}`;
    const enKey = `${item.themeId}::${item.english.trim().toLowerCase()}`;
    themeGreekCounts.set(gkKey, (themeGreekCounts.get(gkKey) ?? 0) + 1);
    themeEnglishCounts.set(enKey, (themeEnglishCounts.get(enKey) ?? 0) + 1);
  }

  const gcseVocabulary = GCSE_VOCABULARY.map((item) => {
    const flags: AuditFlag[] = [];
    const gkKey = `${item.themeId}::${item.greek.trim().toLowerCase()}`;
    const enKey = `${item.themeId}::${item.english.trim().toLowerCase()}`;
    if ((themeGreekCounts.get(gkKey) ?? 0) > 1) {
      flags.push({
        code: 'duplicate_theme_translation',
        severity: 'warning',
        message: `Duplicate Greek term "${item.greek}" in ${item.themeId}.`,
      });
    }
    if ((themeEnglishCounts.get(enKey) ?? 0) > 1) {
      flags.push({
        code: 'duplicate_theme_translation',
        severity: 'warning',
        message: `Duplicate English meaning "${item.english}" in ${item.themeId}.`,
      });
    }
    return { ...item, flags };
  });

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
