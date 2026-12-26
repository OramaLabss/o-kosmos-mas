import { describe, expect, it } from 'vitest';
import { filterWordsByTheme } from '../islandQuests';
import {
  buildAgoraMemoryDeck,
  buildLetterBuilderRounds,
  buildListenMatchRounds,
  calculateMiniGameStars,
  DEFAULT_VOCABULARY_WORDS,
  isColorWordId,
  isShapeWordId,
  MINI_GAME_LEVEL_META,
  normalizeGreekLetters,
} from '../miniGamesEngine';

describe('Greek Mini-Games Engine (Pure Logic)', () => {
  it('normalizes Greek accents, dialytika, and final sigma cleanly to uppercase letters', () => {
    expect(normalizeGreekLetters('Δελφίνι')).toBe('ΔΕΛΦΙΝΙ');
    expect(normalizeGreekLetters('Ήλιος')).toBe('ΗΛΙΟΣ');
    expect(normalizeGreekLetters('Λαγός')).toBe('ΛΑΓΟΣ');
    expect(normalizeGreekLetters('Φεγγάρι')).toBe('ΦΕΓΓΑΡΙ');
    expect(normalizeGreekLetters('Αλεπού')).toBe('ΑΛΕΠΟΥ');
  });

  it('builds 5 non-repeating Listen & Match rounds with 3 distinct illustrated choices each', () => {
    const rounds = buildListenMatchRounds(DEFAULT_VOCABULARY_WORDS, 5, 42);
    expect(rounds).toHaveLength(5);

    const targetIds = new Set<string>();
    for (const round of rounds) {
      targetIds.add(round.target.id);
      expect(round.choices).toHaveLength(3);
      expect(round.choices.some((c) => c.id === round.target.id)).toBe(true);
      const uniqueIds = new Set(round.choices.map((c) => c.id));
      expect(uniqueIds.size).toBe(3);
      for (const c of round.choices) {
        expect(c.imageUrl).toBeTruthy();
      }
    }
    expect(targetIds.size).toBe(5);
  });

  it('builds Greek Letter Builder rounds whose tiles always contain every target letter', () => {
    const rounds = buildLetterBuilderRounds(DEFAULT_VOCABULARY_WORDS, 5, 99);
    expect(rounds).toHaveLength(5);

    for (const round of rounds) {
      expect(round.targetLetters.length).toBeGreaterThanOrEqual(4);
      expect(round.targetLetters.length).toBeLessThanOrEqual(8);
      expect(round.tiles.length).toBeGreaterThan(round.targetLetters.length);

      const available = [...round.tiles.map((t) => t.letter)];
      for (const letter of round.targetLetters) {
        const idx = available.indexOf(letter);
        expect(idx, `Missing letter ${letter} for ${round.word.wordEl}`).toBeGreaterThanOrEqual(0);
        available.splice(idx, 1);
      }
    }
  });

  it('builds a balanced 12-card (6-pair) Agora Memory deck with distinct images per pair', () => {
    const deck = buildAgoraMemoryDeck(DEFAULT_VOCABULARY_WORDS, 6, 7);
    expect(deck).toHaveLength(12);

    const counts = new Map<string, number>();
    const images = new Set<string>();
    for (const card of deck) {
      counts.set(card.pairKey, (counts.get(card.pairKey) ?? 0) + 1);
      if (card.word.imageUrl) images.add(card.word.imageUrl);
    }

    expect(counts.size).toBe(6);
    expect(images.size).toBe(6);
    for (const count of counts.values()) {
      expect(count).toBe(2);
    }
  });

  it('calculates 1–3 star rewards accurately from accuracy and hints', () => {
    expect(calculateMiniGameStars(1, 0).stars).toBe(3);
    expect(calculateMiniGameStars(0.9, 1).stars).toBe(3);
    expect(calculateMiniGameStars(0.9, 2).stars).toBe(2);
    expect(calculateMiniGameStars(0.65, 0).stars).toBe(2);
    expect(calculateMiniGameStars(0.4, 2).stars).toBe(1);
  });

  it('progresses Greek Letter Builder from shorter easy words on Level 1 to longer words on Level 3', () => {
    const lvl1 = buildLetterBuilderRounds(DEFAULT_VOCABULARY_WORDS, 5, 11, 1);
    const lvl3 = buildLetterBuilderRounds(DEFAULT_VOCABULARY_WORDS, 5, 11, 3);

    const avgLen1 = lvl1.reduce((acc, r) => acc + r.targetLetters.length, 0) / lvl1.length;
    const avgLen3 = lvl3.reduce((acc, r) => acc + r.targetLetters.length, 0) / lvl3.length;

    expect(avgLen3).toBeGreaterThan(avgLen1);
  });

  it('progresses Agora Memory Pairs across Colours, Shapes, and balanced Mixed levels', () => {
    const colors = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, 'colors');
    const shapes = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, 'shapes');
    const mixed = filterWordsByTheme(DEFAULT_VOCABULARY_WORDS, 'colors_shapes');

    expect(colors.length).toBe(12);
    expect(shapes.length).toBe(12);
    expect(mixed.length).toBe(24);

    const colorDeckL1 = buildAgoraMemoryDeck(colors, MINI_GAME_LEVEL_META[1].memoryPairs, 15, 1);
    const colorDeckL3 = buildAgoraMemoryDeck(colors, MINI_GAME_LEVEL_META[3].memoryPairs, 15, 3);
    expect(colorDeckL1).toHaveLength(8);
    expect(colorDeckL3).toHaveLength(16);
    expect(colorDeckL1.every((c) => isColorWordId(c.pairKey))).toBe(true);

    const shapeDeckL2 = buildAgoraMemoryDeck(shapes, MINI_GAME_LEVEL_META[2].memoryPairs, 21, 2);
    expect(shapeDeckL2).toHaveLength(12);
    expect(shapeDeckL2.every((c) => isShapeWordId(c.pairKey))).toBe(true);

    const mixedDeckL2 = buildAgoraMemoryDeck(mixed, MINI_GAME_LEVEL_META[2].memoryPairs, 31, 2);
    expect(mixedDeckL2).toHaveLength(12);
    expect(mixedDeckL2.some((c) => isColorWordId(c.pairKey))).toBe(true);
    expect(mixedDeckL2.some((c) => isShapeWordId(c.pairKey))).toBe(true);
  });
});
