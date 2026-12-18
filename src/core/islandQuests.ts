import type { GreekAudioId } from './greekAudioCatalog';
import type { VocabularyWord } from './types';
import type { IslandQuestDef, VocabThemeKey } from './data/quests/types';
import { VOCAB_THEMES, WORD_EMOJI_MAP } from './data/quests/vocabThemes';
import { ISLAND_QUESTS_TERM_1 } from './data/quests/islandsTerm1';
import { ISLAND_QUESTS_TERM_2_AND_3 } from './data/quests/islandsTerm2And3';

export type {
  IslandQuestDef,
  IslandQuestOption,
  IslandQuestStep,
  VocabThemeDef,
  VocabThemeKey,
} from './data/quests/types';

export { VOCAB_THEMES, WORD_EMOJI_MAP };

export const ISLAND_QUESTS: Record<string, IslandQuestDef> = {
  ...ISLAND_QUESTS_TERM_1,
  ...ISLAND_QUESTS_TERM_2_AND_3,
};


/**
 * Pure helper to filter any VocabularyWord list by a curriculum theme key.
 * Returns the full array when `theme === 'all'`.
 */
export function filterWordsByTheme(
  words: readonly VocabularyWord[],
  theme: VocabThemeKey,
): VocabularyWord[] {
  if (theme === 'all') {
    return [...words];
  }
  const themeDef = VOCAB_THEMES.find((t) => t.key === theme);
  if (!themeDef) {
    return [...words];
  }
  const allowed = new Set<GreekAudioId>(themeDef.wordIds);
  return words.filter((w) => allowed.has(w.id));
}

