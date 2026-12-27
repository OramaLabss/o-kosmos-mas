import type { GreekAudioId } from './greekAudioCatalog';

import { taleVoiceId, type NarratorVoiceId } from './data/audio/voices';
import eleniTimings from './data/audio/voices/eleni/storyWordTimings.json';
import kostasTimings from './data/audio/voices/kostas/storyWordTimings.json';

/**
 * Word-level timings captured from ElevenLabs when each chapter is recorded
 * (see `scripts/generate_voice.py`). Each chapter uses its own narrator's timings.
 * Tuple format: [startSeconds, endSeconds, spokenWord]
 */
export type StoryWordTiming = readonly [startSec: number, endSec: number, word: string];

type VoiceTimings = Partial<Record<GreekAudioId, readonly StoryWordTiming[]>>;

const TIMINGS_BY_VOICE: Record<NarratorVoiceId, VoiceTimings> = {
  eleni: eleniTimings as unknown as VoiceTimings,
  kostas: kostasTimings as unknown as VoiceTimings,
};

export const STORY_WORD_TIMINGS: VoiceTimings = Object.fromEntries(
  (Object.keys(eleniTimings) as GreekAudioId[]).map((id) => [
    id,
    TIMINGS_BY_VOICE[taleVoiceId(id.replace(/^story_/, ''))][id],
  ]),
);
