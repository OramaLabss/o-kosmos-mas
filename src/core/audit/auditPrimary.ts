import { GREEK_ALPHABET_CURRICULUM } from '../greekAlphabetCurriculum';
import { GREEK_AUDIO_CATALOG, type GreekAudioId } from '../greekAudioCatalog';
import { ISLAND_QUESTS, VOCAB_THEMES, WORD_EMOJI_MAP } from '../islandQuests';
import {
  DEFAULT_VOCABULARY_WORDS,
  WORD_IMAGE_MAP,
  normalizeGreekLetters,
} from '../miniGamesEngine';
import type { AesopFable, VocabularyWord } from '../types';
import { VILLAGE_DISCOVERY_ITEMS } from '../villageScavengerHunt';
import type {
  AlphabetAuditItem,
  AuditFlag,
  IslandQuestStepAudit,
  VocabAuditItem,
} from './types';

export function buildUsageIndex(fables: readonly AesopFable[]): Map<string, Set<string>> {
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

export function buildVocabAudits(
  cloudVocab: readonly VocabularyWord[],
  usageIndex: Map<string, Set<string>>,
): VocabAuditItem[] {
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

  return vocab;
}

export function buildIslandQuestAudits(): IslandQuestStepAudit[] {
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
  return islandQuestSteps;
}

export function buildAlphabetAudits(vocab: readonly VocabAuditItem[]): AlphabetAuditItem[] {
  const vocabById = new Map(vocab.map((v) => [v.id, v]));
  // Alphabet audit
  const alphabet: AlphabetAuditItem[] = GREEK_ALPHABET_CURRICULUM.map((letter) => {
    const flags: AuditFlag[] = [];
    const targetLetter = normalizeGreekLetters(letter.upper).replace(/ς/g, 'σ');

    for (const tw of letter.targetWords) {
      const norm = normalizeGreekLetters(tw.wordEl).replace(/ς/g, 'σ');
      if (!norm.startsWith(targetLetter)) {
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
      const norm = normalizeGreekLetters(dw.wordEl).replace(/ς/g, 'σ');
      if (norm.startsWith(targetLetter)) {
        flags.push({
          code: 'letter_mismatch',
          severity: 'error',
          message: `Distractor word "${dw.wordEl}" starts with ${letter.upper} (should be a distractor).`,
        });
      }
    }

    for (const sw of letter.spotInWords) {
      const norm = normalizeGreekLetters(sw.wordEl).replace(/ς/g, 'σ');
      if (!norm.includes(targetLetter)) {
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
  return alphabet;
}
