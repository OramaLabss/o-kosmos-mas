import type { CurriculumLevel } from '../../types';
import { ALPHABET_LEVELS } from './alphabetLevels';
import { GCSE_LEVELS } from './gcseLevels';
import { MIDDLE_SCHOOL_LEVELS } from './middleSchoolLevels';
import { CURRICULUM_LEVELS } from './odysseyLevels';
import { SPELLING_LEVELS, WORDS_LEVELS } from './wordsAndSpellingLevels';

export {
  ALPHABET_LEVELS,
  CURRICULUM_LEVELS,
  GCSE_LEVELS,
  MIDDLE_SCHOOL_LEVELS,
  SPELLING_LEVELS,
  WORDS_LEVELS,
};

export const ALL_RELEASEABLE_LEVELS: CurriculumLevel[] = [
  ...ALPHABET_LEVELS,
  ...CURRICULUM_LEVELS,
  ...WORDS_LEVELS,
  ...SPELLING_LEVELS,
  ...MIDDLE_SCHOOL_LEVELS,
  ...GCSE_LEVELS,
];
