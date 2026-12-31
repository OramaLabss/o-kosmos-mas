import { describe, expect, it, vi } from 'vitest';
import type { GreekAudioEntry, GreekAudioId } from '../greekAudioCatalog';
import type { VocabularyWord } from '../types';

const mockCatalog = vi.hoisted(() => {
  const colorIds = [
    'word_mple',
    'word_kokkino',
    'word_kitrino',
    'word_prasino',
    'word_aspro',
    'word_mavro',
    'word_portokali_xroma',
    'word_roz',
    'word_mov',
    'word_kafe',
    'word_gkri',
    'word_chryso',
  ];
  const shapeIds = [
    'word_kyklos',
    'word_trigono',
    'word_tetragono',
    'word_asteri',
    'word_kardia',
    'word_orthogonio',
    'word_oval',
    'word_romvos',
    'word_pentagono',
    'word_exagono',
    'word_imikyklio',
    'word_trapezio',
  ];
  const generalIds = [
    'word_delfini',
    'word_koukouvagia',
    'word_pigasos',
    'word_chelona',
    'word_lagos',
    'word_liontari',
    'word_alepou',
    'word_karavi',
    'word_thalassa',
    'word_spiti',
    'word_ilios',
    'word_feggari',
  ];
  const catalog: Record<string, GreekAudioEntry> = {};
  for (const id of [...colorIds, ...shapeIds, ...generalIds]) {
    catalog[id] = {
      id: id as GreekAudioId,
      category: 'word',
      el: `Λέξη_${id}`,
      en: `Word ${id}`,
      phonetic: id,
      src: `/audio/${id}.mp3`,
    };
  }
  catalog.ui_bravo = {
    id: 'ui_bravo' as GreekAudioId,
    category: 'ui',
    el: 'Μπράβο',
    en: 'Bravo',
    src: '/audio/ui_bravo.mp3',
  };
  return catalog;
});

vi.mock('../greekAudioCatalog', () => ({
  GREEK_AUDIO_CATALOG: mockCatalog,
}));

import {
  COLOR_WORD_DIFFICULTY_ORDER,
  DEFAULT_VOCABULARY_WORDS,
  MINI_GAME_LEVEL_META,
  SHAPE_WORD_DIFFICULTY_ORDER,
  buildAgoraMemoryDeck,
  getLetterBuilderDifficultyScore,
  getWordDifficultyScore,
  isColorWordId,
  isShapeWordId,
  normalizeGreekLetters,
  seededShuffle,
  selectProgressiveSlice,
} from '../memoryPairsEngine';

function getColorWords(): VocabularyWord[] {
  return DEFAULT_VOCABULARY_WORDS.filter((w) => isColorWordId(w.id));
}

function getShapeWords(): VocabularyWord[] {
  return DEFAULT_VOCABULARY_WORDS.filter((w) => isShapeWordId(w.id));
}

describe('memoryPairsEngine', () => {
  it('excludes non-word audio entries from DEFAULT_VOCABULARY_WORDS', () => {
    expect(DEFAULT_VOCABULARY_WORDS.some((w) => w.id === ('ui_bravo' as GreekAudioId))).toBe(false);
    expect(DEFAULT_VOCABULARY_WORDS.some((w) => w.id === 'word_delfini')).toBe(true);
    expect(MINI_GAME_LEVEL_META[1].memoryPairs).toBe(4);
    expect(MINI_GAME_LEVEL_META[2].memoryPairs).toBe(6);
    expect(MINI_GAME_LEVEL_META[3].memoryPairs).toBe(8);
  });

  it('normalizes Greek accents, dialytika, lowercase, final sigma, and strips non-Greek chars', () => {
    expect(normalizeGreekLetters('Δελφίνι')).toBe('δελφινι');
    expect(normalizeGreekLetters('Λαγός')).toBe('λαγος');
    expect(normalizeGreekLetters('ΗΛΙΟΣ')).toBe('ηλιος');
    expect(normalizeGreekLetters('Σκύλος')).toBe('σκυλος');
    expect(normalizeGreekLetters('Σ')).toBe('σ');
    expect(normalizeGreekLetters('Μαΐου!')).toBe('μαιου');
    expect(normalizeGreekLetters('  123 abc ')).toBe('');
  });

  it('seededShuffle shuffles deterministically without mutating input and supports omitted seed', () => {
    const input = [1, 2, 3, 4, 5, 6];
    expect(seededShuffle(input, 42)).toEqual(seededShuffle(input, 42));
    expect(seededShuffle(input, 42)).not.toEqual(seededShuffle(input, 99));
    expect(input).toEqual([1, 2, 3, 4, 5, 6]);
    expect([...seededShuffle(input)].sort()).toEqual(input);
  });

  it('identifies color/shape IDs and computes difficulty scores across all categories', () => {
    expect(isColorWordId('word_mple')).toBe(true);
    expect(isColorWordId('word_kyklos')).toBe(false);
    expect(isShapeWordId('word_kyklos')).toBe(true);
    expect(isShapeWordId('word_mple')).toBe(false);

    expect(getWordDifficultyScore(DEFAULT_VOCABULARY_WORDS.find((w) => w.id === 'word_mple')!)).toBe(
      0,
    );
    expect(
      getWordDifficultyScore(DEFAULT_VOCABULARY_WORDS.find((w) => w.id === 'word_chryso')!),
    ).toBe(COLOR_WORD_DIFFICULTY_ORDER.length - 1);
    expect(
      getWordDifficultyScore(DEFAULT_VOCABULARY_WORDS.find((w) => w.id === 'word_kyklos')!),
    ).toBe(0);
    expect(
      getWordDifficultyScore(DEFAULT_VOCABULARY_WORDS.find((w) => w.id === 'word_trapezio')!),
    ).toBe(SHAPE_WORD_DIFFICULTY_ORDER.length - 1);

    const custom: VocabularyWord = {
      id: 'word_delfini',
      wordEl: 'Δελφίνι',
      wordEn: 'Dolphin',
      category: 'animals',
      audioUrlEl: '/a.mp3',
      imageUrl: null,
    };
    expect(getWordDifficultyScore(custom)).toBe(7);

    // Letter Builder difficulty: transparent < η/υ/ω homophone < digraph
    const transparent: VocabularyWord = { ...custom, wordEl: 'Γάτα' };
    const homophone: VocabularyWord = { ...custom, wordEl: 'Ήλιος' };
    const digraph: VocabularyWord = { ...custom, wordEl: 'Μπλε' };
    expect(getLetterBuilderDifficultyScore(transparent)).toBe(4);
    expect(getLetterBuilderDifficultyScore(homophone)).toBe(105);
    expect(getLetterBuilderDifficultyScore(digraph)).toBe(204);
  });

  it('selectProgressiveSlice covers total <= count, levels 1..3, and fallback pool filling', () => {
    const small = ['a', 'b', 'c'];
    expect(selectProgressiveSlice(small, 5, 1, 1).sort()).toEqual(small);

    const items = Array.from({ length: 12 }, (_, i) => i);
    const l1 = selectProgressiveSlice(items, 4, 1, 7);
    const l2 = selectProgressiveSlice(items, 4, 2, 7);
    const l3 = selectProgressiveSlice(items, 4, 3, 7);
    expect(l1).toHaveLength(4);
    expect(l2).toHaveLength(4);
    expect(l3).toHaveLength(4);

    // Trigger fallback pool when primaryPool slice is smaller than count
    const fallbackItems = [0, 1, 2, 3, 4, 5, 6, 7];
    expect(selectProgressiveSlice(fallbackItems, 7, 2, 3)).toHaveLength(7);
    expect(selectProgressiveSlice(fallbackItems, 7, 2)).toHaveLength(7);
    expect(selectProgressiveSlice(fallbackItems, 4, 3, 9)).toHaveLength(4);
  });

  describe('buildAgoraMemoryDeck', () => {
    it('returns empty array for zero, negative, or NaN pairCount', () => {
      expect(buildAgoraMemoryDeck(DEFAULT_VOCABULARY_WORDS, 0, 1)).toEqual([]);
      expect(buildAgoraMemoryDeck(DEFAULT_VOCABULARY_WORDS, -4, 1)).toEqual([]);
      expect(buildAgoraMemoryDeck(DEFAULT_VOCABULARY_WORDS, Number.NaN, 1)).toEqual([]);
    });

    it('falls back to DEFAULT_VOCABULARY_WORDS when words is empty and builds exact pairs', () => {
      const deck = buildAgoraMemoryDeck([], 6, 7);
      expect(deck).toHaveLength(12);
      const counts = new Map<string, number>();
      for (const card of deck) {
        counts.set(card.pairKey, (counts.get(card.pairKey) ?? 0) + 1);
      }
      expect(counts.size).toBe(6);
      expect([...counts.values()].every((c) => c === 2)).toBe(true);
    });

    it('builds color-only, shape-only, and balanced mixed decks across levels 1..3', () => {
      const colors = getColorWords();
      const shapes = getShapeWords();
      const mixed = [...colors, ...shapes];

      const colorL1 = buildAgoraMemoryDeck(colors, 4, 15, 1);
      expect(colorL1).toHaveLength(8);
      expect(colorL1.every((c) => isColorWordId(c.pairKey))).toBe(true);

      const shapeL2 = buildAgoraMemoryDeck(shapes, 6, 21, 2);
      expect(shapeL2).toHaveLength(12);
      expect(shapeL2.every((c) => isShapeWordId(c.pairKey))).toBe(true);

      const mixedL3 = buildAgoraMemoryDeck(mixed, 8, 31, 3);
      expect(mixedL3).toHaveLength(16);
      const uniqueColors = new Set(mixedL3.filter((c) => isColorWordId(c.pairKey)).map((c) => c.pairKey));
      const uniqueShapes = new Set(mixedL3.filter((c) => isShapeWordId(c.pairKey)).map((c) => c.pairKey));
      expect(uniqueColors.size).toBe(4);
      expect(uniqueShapes.size).toBe(4);
    });

    it('builds general vocabulary decks with and without seed/level and deduplicates shared imageUrls', () => {
      const sharedImgWords: VocabularyWord[] = [
        {
          id: 'word_chelona',
          wordEl: 'Χελώνα',
          wordEn: 'Tortoise',
          category: 'animals',
          audioUrlEl: '/a.mp3',
          imageUrl: '/images/shared.webp',
        },
        {
          id: 'word_lagos',
          wordEl: 'Λαγός',
          wordEn: 'Hare',
          category: 'animals',
          audioUrlEl: '/b.mp3',
          imageUrl: '/images/shared.webp',
        },
        {
          id: 'word_spiti',
          wordEl: 'Σπίτι',
          wordEn: 'House',
          category: 'home',
          audioUrlEl: '/c.mp3',
          imageUrl: null,
        },
        {
          id: 'word_ilios',
          wordEl: 'Ήλιος',
          wordEn: 'Sun',
          category: 'nature',
          audioUrlEl: '/d.mp3',
          imageUrl: null,
        },
      ];
      // Level defined with non-mixed general pool
      const deckWithLevel = buildAgoraMemoryDeck(sharedImgWords, 3, 5, 1);
      expect(deckWithLevel).toHaveLength(6);

      // No seed & no level
      const deckUnseeded = buildAgoraMemoryDeck(sharedImgWords, 2);
      expect(deckUnseeded).toHaveLength(4);
      // Shared image deduplicated so tortoise & hare do not both appear
      const ids = new Set(deckUnseeded.map((c) => c.pairKey));
      expect(ids.has('word_chelona') && ids.has('word_lagos')).toBe(false);
    });

    it('is deterministic for identical seeds across repeated calls', () => {
      const d1 = buildAgoraMemoryDeck(DEFAULT_VOCABULARY_WORDS, 6, 123, 2);
      const d2 = buildAgoraMemoryDeck(DEFAULT_VOCABULARY_WORDS, 6, 123, 2);
      expect(d1.map((c) => c.cardId)).toEqual(d2.map((c) => c.cardId));
    });
  });
});
