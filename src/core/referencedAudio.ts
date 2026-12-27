import { GREEK_ALPHABET_CURRICULUM } from './greekAlphabetCurriculum';
import { GREEK_AUDIO_CATALOG } from './greekAudioCatalog';

/**
 * Every recording the app can actually play. Only these go into the offline download;
 * other files under `public/audio` (spare narrator takes) are left out.
 */
export function getReferencedAudioPaths(): Set<string> {
  return new Set([
    ...Object.values(GREEK_AUDIO_CATALOG).map((entry) => entry.src),
    ...GREEK_ALPHABET_CURRICULUM.map((letter) => letter.audioPath),
  ]);
}
