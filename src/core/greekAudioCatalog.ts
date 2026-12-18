import type { GreekAudioEntry, GreekAudioId } from './data/audio/types';
import { UI_NAVIGATION_AUDIO } from './data/audio/uiNavigationAudio';
import { VOCABULARY_AUDIO } from './data/audio/vocabularyAudio';
import { STORIES_AUDIO } from './data/audio/storiesAudio';

export type { GreekAudioEntry, GreekAudioId } from './data/audio/types';

export const GREEK_AUDIO_CATALOG = {
  ...UI_NAVIGATION_AUDIO,
  ...VOCABULARY_AUDIO,
  ...STORIES_AUDIO,
} as Record<GreekAudioId, GreekAudioEntry>;

export const WEEKLY_PRACTICE_WORDS: GreekAudioId[] = [
  'word_delfini',
  'word_koukouvagia',
  'word_pigasos',
  'word_elia',
  'word_chelona',
  'word_thalassa',
  'word_karavi',
  'word_ilios',
];

