import {
  GREEK_ALPHABET_CURRICULUM,
  type AlphabetWordCard,
  type GreekLetterCurriculum,
} from '../../core/greekAlphabetCurriculum';
import { deterministicShuffle } from '../../utils/deterministicRandom';

export type HomeworkStage = 1 | 2 | 3 | 4 | 5 | 'complete';

export interface HuntWordItem extends AlphabetWordCard {
  isTarget: boolean;
}

export function stripGreekAccents(input: string): string {
  return input.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function buildLowercaseChoices(letter: GreekLetterCurriculum): string[] {
  const pool = GREEK_ALPHABET_CURRICULUM.filter((l) => l.id !== letter.id);
  const idx1 = (letter.index * 5 + 3) % pool.length;
  let idx2 = (letter.index * 11 + 7) % pool.length;
  if (idx2 === idx1) idx2 = (idx2 + 1) % pool.length;
  return deterministicShuffle(
    [letter.lower, pool[idx1].lower, pool[idx2].lower],
    letter.index * 17 + 9,
  );
}

export function buildHuntCards(letter: GreekLetterCurriculum): HuntWordItem[] {
  const combined: HuntWordItem[] = [
    ...letter.targetWords.map((w) => ({ ...w, isTarget: true })),
    ...letter.distractorWords.map((w) => ({ ...w, isTarget: false })),
  ];
  return deterministicShuffle(combined, letter.index * 31 + 13);
}
