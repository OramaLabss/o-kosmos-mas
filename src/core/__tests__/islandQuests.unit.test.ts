import { describe, expect, it } from 'vitest';
import { GREEK_AUDIO_CATALOG } from '../greekAudioCatalog';
import { filterWordsByTheme, ISLAND_QUESTS, VOCAB_THEMES } from '../islandQuests';
import { CURRICULUM_LEVELS } from '../levelRelease';
import { DEFAULT_VOCABULARY_WORDS } from '../miniGamesEngine';

describe('8-Island Odyssey Quests & Curriculum Vocabulary Themes', () => {
  it('defines a 4-step Greek quest with valid audio IDs for all 8 curriculum islands', () => {
    expect(CURRICULUM_LEVELS).toHaveLength(8);
    for (const level of CURRICULUM_LEVELS) {
      const quest = ISLAND_QUESTS[level.id];
      expect(quest, `Missing quest for ${level.id}`).toBeDefined();
      expect(quest.steps).toHaveLength(4);
      expect(quest.wordIds.length).toBeGreaterThanOrEqual(6);
      for (const wid of quest.wordIds) {
        expect(GREEK_AUDIO_CATALOG[wid], `Invalid wordId ${wid}`).toBeDefined();
      }
      for (const step of quest.steps) {
        expect(GREEK_AUDIO_CATALOG[step.audioId]).toBeDefined();
        expect(step.options).toHaveLength(3);
        expect(step.options.filter((o) => o.isCorrect)).toHaveLength(1);
      }
    }
  });

  it('provides 80+ spoken Greek vocabulary words and non-empty curriculum themes', () => {
    expect(DEFAULT_VOCABULARY_WORDS.length).toBeGreaterThanOrEqual(80);
    expect(VOCAB_THEMES.length).toBeGreaterThanOrEqual(9);
    for (const theme of VOCAB_THEMES) {
      const filtered = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, theme.key);
      expect(filtered.length, `Empty theme ${theme.key}`).toBeGreaterThanOrEqual(4);
    }
  });
});
