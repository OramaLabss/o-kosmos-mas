import type { GreekLetterCurriculum } from './data/alphabet/types';
import { LETTERS_ALPHA_THETA } from './data/alphabet/lettersAlphaTheta';
import { LETTERS_IOTA_PI } from './data/alphabet/lettersIotaPi';
import { LETTERS_RHO_OMEGA } from './data/alphabet/lettersRhoOmega';

export type {
  AlphabetWordCard,
  GreekLetterCurriculum,
  SpotInWordEntry,
  StrokePoint,
} from './data/alphabet/types';

export const GREEK_ALPHABET_CURRICULUM: GreekLetterCurriculum[] = [
  ...LETTERS_ALPHA_THETA,
  ...LETTERS_IOTA_PI,
  ...LETTERS_RHO_OMEGA,
];

const LETTER_BY_ID = new Map<string, GreekLetterCurriculum>(
  GREEK_ALPHABET_CURRICULUM.map((letter) => [letter.id, letter]),
);

export function getGreekLetterById(id: string): GreekLetterCurriculum | undefined {
  return LETTER_BY_ID.get(id);
}

