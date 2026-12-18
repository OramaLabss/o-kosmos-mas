import type { GcseVocabItem } from './types';
import { GCSE_VOCAB_THEME_1 } from './vocabTheme1Identity';
import { GCSE_VOCAB_THEME_2 } from './vocabTheme2Travel';
import { GCSE_VOCAB_THEME_3 } from './vocabTheme3School';
import { GCSE_VOCAB_THEME_4 } from './vocabTheme4Work';
import { GCSE_VOCAB_THEME_5 } from './vocabTheme5Global';

export {
  GCSE_VOCAB_THEME_1,
  GCSE_VOCAB_THEME_2,
  GCSE_VOCAB_THEME_3,
  GCSE_VOCAB_THEME_4,
  GCSE_VOCAB_THEME_5,
};

export const GCSE_VOCABULARY: GcseVocabItem[] = [
  ...GCSE_VOCAB_THEME_1,
  ...GCSE_VOCAB_THEME_2,
  ...GCSE_VOCAB_THEME_3,
  ...GCSE_VOCAB_THEME_4,
  ...GCSE_VOCAB_THEME_5,
];
