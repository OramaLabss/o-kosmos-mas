import {
  GCSE_PRONOUNS,
  GCSE_VERBS,
  GCSE_VOCABULARY,
  type GcseVerbTenseMeta,
  type GcseVocabItem,
} from '../../core/gcseCurriculum';
import { deterministicShuffle } from '../../utils/deterministicRandom';
import type { VerbDrillQuestion, VocabQuestion } from './gcseTypes';

export function buildVocabQuestions(
  items: GcseVocabItem[],
  themeSeed: number,
): VocabQuestion[] {
  if (!Array.isArray(items) || items.length === 0) return [];
  const safeSeed = Number.isFinite(themeSeed) ? Math.trunc(themeSeed) : 0;
  const ordered = deterministicShuffle(items, safeSeed + items.length * 13);
  return ordered.map((item, idx) => {
    const direction: 'el-to-en' | 'en-to-el' = idx % 2 === 0 ? 'el-to-en' : 'en-to-el';
    const correctAnswer = direction === 'el-to-en' ? item.english : item.greek;
    const pool = GCSE_VOCABULARY.filter(
      (candidate) => candidate.id !== item.id && candidate.themeId === item.themeId,
    );
    const distractorValues: string[] = [];
    for (const candidate of deterministicShuffle(pool, safeSeed + idx * 31 + 7)) {
      const value = direction === 'el-to-en' ? candidate.english : candidate.greek;
      if (value !== correctAnswer && !distractorValues.includes(value)) {
        distractorValues.push(value);
      }
      if (distractorValues.length >= 3) break;
    }

    const options = deterministicShuffle(
      [correctAnswer, ...distractorValues],
      safeSeed + idx * 53 + 11,
    );

    return {
      item,
      direction,
      prompt: direction === 'el-to-en' ? item.greek : item.english,
      correctAnswer,
      options,
    };
  });
}

export function buildVerbDrillQuestions(
  tenseMeta: GcseVerbTenseMeta,
  seed: number,
): VerbDrillQuestion[] {
  if (GCSE_VERBS.length === 0 || GCSE_PRONOUNS.length === 0) return [];
  const safeSeed = Number.isFinite(seed) ? Math.trunc(seed) : 0;
  const verbs = deterministicShuffle(GCSE_VERBS, safeSeed + 19);
  return verbs.map((verb, idx) => {
    const pronounIdx =
      (((idx * 5 + safeSeed) % GCSE_PRONOUNS.length) + GCSE_PRONOUNS.length) %
      GCSE_PRONOUNS.length;
    const pronoun = GCSE_PRONOUNS[pronounIdx];
    const correctForm = verb.conjugations[tenseMeta.tense][pronoun.key];

    const distractorSet = new Set<string>();
    // Prefer other conjugations of the same verb in the same tense + same person in other tenses
    for (const p of GCSE_PRONOUNS) {
      const form = verb.conjugations[tenseMeta.tense][p.key];
      if (form !== correctForm) distractorSet.add(form);
    }
    for (const otherTense of ['present', 'past', 'future'] as const) {
      if (otherTense !== tenseMeta.tense) {
        const form = verb.conjugations[otherTense][pronoun.key];
        if (form !== correctForm) distractorSet.add(form);
      }
    }

    const distractors = deterministicShuffle(Array.from(distractorSet), safeSeed + idx * 41).slice(
      0,
      3,
    );
    const options = deterministicShuffle([correctForm, ...distractors], safeSeed + idx * 67 + 3);

    return { verb, pronoun, correctForm, options };
  });
}
