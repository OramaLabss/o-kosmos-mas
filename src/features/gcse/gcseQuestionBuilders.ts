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
  const ordered = deterministicShuffle(items, themeSeed + items.length * 13);
  return ordered.map((item, idx) => {
    const direction: 'el-to-en' | 'en-to-el' = idx % 2 === 0 ? 'el-to-en' : 'en-to-el';
    const pool = GCSE_VOCABULARY.filter(
      (candidate) => candidate.id !== item.id && candidate.themeId === item.themeId,
    );
    const distractors = deterministicShuffle(pool, themeSeed + idx * 31 + 7)
      .slice(0, 3)
      .map((d) => (direction === 'el-to-en' ? d.english : d.greek));

    const correctAnswer = direction === 'el-to-en' ? item.english : item.greek;
    const options = deterministicShuffle([correctAnswer, ...distractors], themeSeed + idx * 53 + 11);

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
  const verbs = deterministicShuffle(GCSE_VERBS, seed + 19);
  return verbs.map((verb, idx) => {
    const pronoun = GCSE_PRONOUNS[(idx * 5 + seed) % GCSE_PRONOUNS.length];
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

    const distractors = deterministicShuffle(Array.from(distractorSet), seed + idx * 41).slice(
      0,
      3,
    );
    const options = deterministicShuffle([correctForm, ...distractors], seed + idx * 67 + 3);

    return { verb, pronoun, correctForm, options };
  });
}
